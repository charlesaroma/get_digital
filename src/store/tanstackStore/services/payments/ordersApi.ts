/* ordersApi: everything paid (boost votes, VIP passes, tickets) is one PesaPal order.
   Live: `POST payments/orders` → { reference, redirectUrl } (PesaPal's checkout page, shown inside
   the site), then `GET payments/orders/:reference` until PesaPal settles it. Votes and tickets are
   added only when PesaPal's IPN tells the server, never from the browser.
   Dummy mode: a pretend PesaPal that approves after a few seconds. 13 votes, or a buyer named
   "Fail", is turned down, so the failed screen can be tried. */
import polls from "@/data/polls.json";
import { chargesFor } from "@/utils/charges";
import { ApiError, http, mockApi, useMockApi } from "../api";
import { currentMember } from "../auth/memberSession";
import { dummyTicketTypes } from "../tickets/ticketTypesApi";
import type { CheckoutResult, PaymentOrder, PaymentOrderInput, Poll } from "../types";
import { dummyNominees } from "../voting/nomineesApi";
import { assertOpen, dummyVipPasses, nextKampalaMidnight, passKey } from "../voting/votesApi";

/** Dummy checkout links start with this; the pay step shows a pretend PesaPal for them. */
export const MOCK_CHECKOUT = "mock-pesapal:";
const APPROVE_AFTER_MS = 4000;

const ref = () => `GD-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;
const pollOf = (id: string) => (polls as Poll[]).find((p) => p.id === id);
const orders = new Map<string, { order: PaymentOrder; input: PaymentOrderInput; memberId: string | null; createdAt: number }>();

/** The order's price before charges, checked like the server would. */
function priceOf(input: PaymentOrderInput) {
  if (input.kind === "ticket") {
    const lines = input.items.filter((i) => i.quantity > 0);
    if (!lines.length) throw new ApiError(422, "empty", "Choose at least one ticket.");
    return lines.reduce((sum, line) => {
      const t = dummyTicketTypes.find((x) => x.id === line.ticketTypeId);
      if (!t || !t.active) throw new ApiError(422, "unavailable", "One of these tickets is no longer on sale.");
      if (t.capacity - t.sold < line.quantity) throw new ApiError(409, "sold_out", `Only ${t.capacity - t.sold} ${t.name} tickets are left.`);
      return sum + t.price * line.quantity;
    }, 0);
  }
  const poll = pollOf(input.pollId);
  assertOpen(poll);
  if (!dummyNominees.some((n) => n.id === input.nomineeId)) throw new ApiError(404, "not_found", "Nominee not found.");
  if (input.kind === "vip") {
    const pack = poll.vip.packages?.find((p) => p.id === input.packageId);
    if (!poll.vip.enabled || !pack) throw new ApiError(422, "bad_package", "This VIP package is not available.");
    const member = currentMember();
    if (!member) throw new ApiError(401, "sign_in", "Sign in with Google or Apple to become a VIP voter.");
    if (dummyVipPasses.has(passKey(member.id, poll.id))) throw new ApiError(409, "already_vip", "You're already a VIP voter in this campaign.");
    return pack.price;
  }
  const n = Math.trunc(input.votes);
  const { enabled, pricePerVote = 0, min = 1, max = 10000 } = poll.boost;
  if (!enabled || n < min || n > max) throw new ApiError(422, "bad_quantity", `Choose between ${min} and ${max} votes.`);
  return n * pricePerVote;
}

/** PesaPal said yes: add the votes, the pass or the tickets. */
function fulfil(entry: NonNullable<ReturnType<typeof orders.get>>) {
  const { input, order } = entry;
  if (input.kind === "ticket") {
    const tickets = input.items.filter((i) => i.quantity > 0).flatMap((line) => {
      const t = dummyTicketTypes.find((x) => x.id === line.ticketTypeId)!;
      t.sold += line.quantity;
      return Array.from({ length: line.quantity }, () => ({ ticketTypeId: t.id, checkedInAt: null }));
    });
    order.tickets = tickets.map((t, i) => ({ ...t, code: `${order.reference}-${i + 1}` }));
    return;
  }
  const nominee = dummyNominees.find((n) => n.id === input.nomineeId)!;
  if (input.kind === "votes") {
    nominee.votes += input.votes;
    order.votes = input.votes;
    return;
  }
  const pack = pollOf(input.pollId)!.vip.packages!.find((p) => p.id === input.packageId)!;
  nominee.votes += pack.instantVotes;
  order.votes = pack.instantVotes;
  order.ticketCode = `${order.reference}-VIP`;
  if (entry.memberId) {
    dummyVipPasses.set(passKey(entry.memberId, input.pollId), {
      packageId: pack.id, packageName: pack.name, nomineeId: nominee.id, nomineeName: nominee.name,
      dailyVotes: pack.dailyVotes, votesGiven: pack.instantVotes, day: 1, nextCreditAt: nextKampalaMidnight(), running: true, ticketCode: order.ticketCode,
    });
  }
}

const declined = (input: PaymentOrderInput) =>
  (input.kind === "votes" && input.votes === 13) || (input.kind === "ticket" && input.buyer.name.trim().toLowerCase() === "fail");

export const createOrder = (input: PaymentOrderInput) =>
  useMockApi
    ? mockApi<CheckoutResult>(() => {
        const { totalUGX, chargesUGX } = chargesFor(priceOf(input));
        if (!totalUGX) throw new ApiError(422, "free", "Nothing to pay for.");
        const reference = ref();
        const order: PaymentOrder = {
          reference, status: "pending", kind: input.kind, amountUGX: totalUGX, chargesUGX,
          ...(input.kind === "ticket"
            ? { eventId: input.eventId, buyerName: input.buyer.name, email: input.buyer.email }
            : { pollId: input.pollId, nomineeId: input.nomineeId, ...(input.kind === "vip" ? { packageId: input.packageId } : { votes: input.votes }) }),
        };
        orders.set(reference, { order, input, memberId: currentMember()?.id ?? null, createdAt: Date.now() });
        return { reference, redirectUrl: `${MOCK_CHECKOUT}${reference}` };
      }, 900)
    : http.post<CheckoutResult>("payments/orders", input, { realm: "member" });

export const getOrder = (reference: string, { signal }: { signal?: AbortSignal } = {}) =>
  useMockApi
    ? mockApi<PaymentOrder>(() => {
        const entry = orders.get(reference);
        if (!entry) throw new ApiError(404, "not_found", "We couldn't find that payment.");
        if (entry.order.status === "pending" && Date.now() - entry.createdAt >= APPROVE_AFTER_MS) {
          if (declined(entry.input)) {
            entry.order.status = "failed";
            entry.order.failReason = "Insufficient balance on the mobile money account";
          } else {
            fulfil(entry);
            entry.order.status = "completed";
            entry.order.paidAt = new Date().toISOString();
          }
        }
        return structuredClone(entry.order);
      }, 150, signal)
    : http.get<PaymentOrder>(`payments/orders/${encodeURIComponent(reference)}`, { signal });
