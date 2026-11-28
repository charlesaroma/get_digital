/* votesApi: the free daily vote (signed in with Google or Apple), the voter's standing in a poll,
   and where a VIP pass's daily votes go. Boost and VIP are paid through payments/ordersApi.
   The real rules (one free vote per voter and device, per category, per day, open and close
   times) live on the server. Dummy mode imitates them so the flow can be tried end to end. */
import polls from "@/data/polls.json";
import { ApiError, http, mockApi, useMockApi } from "../api";
import { currentMember } from "../auth/memberSession";
import type { FreeVoteInput, FreeVoteResult, MyVoteStatus, Poll, VipPass } from "../types";
import { dummyNominees } from "./nomineesApi";

const pollOf = (id: string) => (polls as Poll[]).find((p) => p.id === id);

/** Kampala midnight, the moment tomorrow's free vote opens. */
export const nextKampalaMidnight = (now = Date.now()) => {
  const EAT = 3 * 3_600_000;
  const local = new Date(now + EAT);
  local.setUTCHours(24, 0, 0, 0);
  return new Date(local.getTime() - EAT).toISOString();
};
const kampalaDay = (now = Date.now()) => new Date(now + 3 * 3_600_000).toISOString().slice(0, 10);

/* Dummy "database": free votes used, and VIP passes, by member and poll. */
const used = new Map<string, string | null>(); // member|poll|category|period → next free vote
export const dummyVipPasses = new Map<string, VipPass>(); // member|poll → pass
export const passKey = (memberId: string, pollId: string) => `${memberId}|${pollId}`;

export function assertOpen(poll: Poll | undefined): asserts poll is Poll {
  const now = Date.now();
  if (!poll || poll.status !== "open" || now < Date.parse(poll.opensAt) || now > Date.parse(poll.closesAt)) {
    throw new ApiError(409, "not_open", "Voting is not open for this campaign.");
  }
}

const requireMember = () => {
  const m = currentMember();
  if (!m) throw new ApiError(401, "sign_in", "Sign in with Google or Apple to vote.");
  return m;
};

const usedKey = (memberId: string, poll: Poll, categoryId: string) =>
  `${memberId}|${poll.id}|${categoryId}|${poll.freeVotes.period === "day" ? kampalaDay() : "all"}`;

export const castFreeVote = (input: FreeVoteInput) =>
  useMockApi
    ? mockApi<FreeVoteResult>(() => {
        const member = requireMember();
        const poll = pollOf(input.pollId);
        assertOpen(poll);
        const key = usedKey(member.id, poll, input.categoryId);
        if (used.has(key)) {
          throw new ApiError(429, "free_vote_used", poll.freeVotes.period === "day"
            ? "You've used today's free vote in this category. Come back tomorrow, or boost with paid votes."
            : "You've already voted in this category.");
        }
        const nominee = dummyNominees.find((n) => n.id === input.nomineeId);
        if (!nominee) throw new ApiError(404, "not_found", "Nominee not found.");
        const next = poll.freeVotes.period === "day" ? nextKampalaMidnight() : poll.closesAt;
        used.set(key, next);
        nominee.votes += 1;
        return { nomineeId: nominee.id, added: 1, votes: nominee.votes, nextFreeVoteAt: next };
      }, 700)
    : http.post<FreeVoteResult>(`polls/${input.pollId}/votes`, input, { realm: "member" });

export const getMyVote = (pollId: string, { signal }: { signal?: AbortSignal } = {}) =>
  useMockApi
    ? mockApi<MyVoteStatus>(() => {
        const member = currentMember();
        const poll = pollOf(pollId);
        if (!member || !poll) return { freeVotes: {}, vip: null };
        const freeVotes = Object.fromEntries(poll.categories.map((c) => [c.id, used.get(usedKey(member.id, poll, c.id)) ?? null]));
        return { freeVotes, vip: dummyVipPasses.get(passKey(member.id, pollId)) ?? null };
      }, 200, signal)
    : http.get<MyVoteStatus>(`polls/${pollId}/me`, { signal, realm: "member" });

/** A VIP voter sends their daily votes to another nominee, from the next day on. */
export const setVipNominee = ({ pollId, nomineeId }: { pollId: string; nomineeId: string }) =>
  useMockApi
    ? mockApi<VipPass>(() => {
        const member = requireMember();
        const pass = dummyVipPasses.get(passKey(member.id, pollId));
        const nominee = dummyNominees.find((n) => n.id === nomineeId);
        if (!pass) throw new ApiError(404, "not_vip", "You're not a VIP voter in this campaign.");
        if (!nominee) throw new ApiError(404, "not_found", "Nominee not found.");
        const next = { ...pass, nomineeId, nomineeName: nominee.name };
        dummyVipPasses.set(passKey(member.id, pollId), next);
        return next;
      }, 500)
    : http.put<VipPass>(`polls/${pollId}/vip/nominee`, { nomineeId }, { realm: "member" });
