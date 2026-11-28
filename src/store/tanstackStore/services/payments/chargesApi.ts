/* chargesApi: the service & payment fee rates added on top of every price. The server's are the
   ones charged; these only show the total before checkout. */
import { http, mockApi, useMockApi } from "../api";
import { DEFAULT_RATES } from "@/utils/charges";
import type { ChargeRates } from "../types";

export const getChargeRates = ({ signal }: { signal?: AbortSignal } = {}) =>
  useMockApi ? mockApi(() => DEFAULT_RATES, 100, signal) : http.get<ChargeRates>("payments/charges", { signal });
