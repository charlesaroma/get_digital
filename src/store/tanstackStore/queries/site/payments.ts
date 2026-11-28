/* Payment hooks: the charges shown before paying, starting a PesaPal checkout, and checking an
   order until PesaPal settles it. Only the server's answer counts; nothing in the address does. */
import { useEffect } from "react";
import { queryOptions, skipToken, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { chargesFor, DEFAULT_RATES } from "@/utils/charges";
import { useMockApi } from "../../services/api";
import { getChargeRates } from "../../services/payments/chargesApi";
import { createOrder, getOrder, MOCK_CHECKOUT } from "../../services/payments/ordersApi";
import { siteRoot } from "../keys";
import { ticketTypesQuery } from "./tickets";
import { nomineesQuery } from "./voting";

const chargesQuery = () => queryOptions({ queryKey: [...siteRoot, "charges"], queryFn: ({ signal }) => getChargeRates({ signal }), staleTime: 10 * 60_000 });

/** Price, fee and total for a price in UGX, with the server's current rates. */
export function useCharges(priceUGX: number) {
  const { data = DEFAULT_RATES } = useQuery(chargesQuery());
  return chargesFor(priceUGX, data);
}

export const useCreateOrder = () => useMutation({ mutationFn: createOrder });

// Every 3 s for up to 2 minutes after a return; the pay window waits up to 10 minutes.
const RETURN_CHECKS = 40;
const WINDOW_CHECKS = 200;

/**
 * An order checked every 3 seconds until it settles. `recheck` asks again at once.
 * When it completes, the leaderboard, seats left and the voter's standing are refreshed.
 */
export function usePaymentOrder(reference: string | null | undefined, { maxChecks = RETURN_CHECKS } = {}) {
  const qc = useQueryClient();
  const queryKey = [...siteRoot, "payments", reference ?? ""];
  const query = useQuery({
    queryKey,
    queryFn: reference ? ({ signal }) => getOrder(reference, { signal }) : skipToken,
    staleTime: 0,
    gcTime: 0,
    retry: 2,
    refetchInterval: (q) => (q.state.data?.status === "pending" && q.state.dataUpdateCount < maxChecks ? (useMockApi ? 1500 : 3000) : false),
  });
  const checks = qc.getQueryState(queryKey)?.dataUpdateCount ?? 0;
  const pending = !query.data || query.data.status === "pending";
  const status = query.data?.status;

  useEffect(() => {
    if (status !== "completed") return;
    qc.invalidateQueries({ queryKey: nomineesQuery().queryKey });
    qc.invalidateQueries({ queryKey: ticketTypesQuery().queryKey });
    qc.invalidateQueries({ queryKey: ["member"] });
  }, [status, qc]);

  return {
    order: query.data,
    checking: Boolean(reference) && !query.isError && pending && checks < maxChecks,
    gaveUp: pending && checks >= maxChecks,
    notFound: query.isError,
    recheck: query.refetch,
  };
}

/** The order being paid in the pay window, which waits longer: approving on a phone takes a while. */
export const useCheckoutWindow = (reference: string | null | undefined) => usePaymentOrder(reference, { maxChecks: WINDOW_CHECKS });

/** Dummy mode's pretend PesaPal: the pay step shows its own screen instead of PesaPal's page. */
export const isMockCheckout = (url: string | undefined) => Boolean(url?.startsWith(MOCK_CHECKOUT));

/** The message the return page (inside the pay window's frame) sends when PesaPal is done. */
export const PAYMENT_RETURN_MESSAGE = "gd:payment-return";
