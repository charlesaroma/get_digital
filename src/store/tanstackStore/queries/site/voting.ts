/* Voting hooks. Totals refresh every 20 seconds while a page is open, and right after a vote. */
import { queryOptions, skipToken, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { listNominees } from "../../services/voting/nomineesApi";
import { listPolls } from "../../services/voting/pollsApi";
import { castFreeVote, getMyVote, setVipNominee } from "../../services/voting/votesApi";
import type { Nominee, Poll } from "../../services/types";
import { memberRoot, siteRoot } from "../keys";

export const pollsQuery = () => queryOptions({ queryKey: [...siteRoot, "polls"], queryFn: ({ signal }) => listPolls({ signal }) });
export const nomineesQuery = () =>
  queryOptions({ queryKey: [...siteRoot, "nominees"], queryFn: ({ signal }) => listNominees({ signal }), refetchInterval: 20_000 });

export const usePolls = () => useQuery(pollsQuery());
export const useNominees = () => useQuery(nomineesQuery());
export const usePoll = (slug: string | undefined) =>
  useQuery({ ...pollsQuery(), select: (polls: Poll[]) => polls.find((p) => p.slug === slug) ?? null });
export const usePollNominees = (pollId: string | undefined) =>
  useQuery({ ...nomineesQuery(), enabled: Boolean(pollId), select: (all: Nominee[]) => all.filter((n) => n.pollId === pollId) });

/** The signed-in voter's standing in a poll. Nothing to ask while signed out. */
export const myVoteQuery = (memberId: string | undefined, pollId: string | undefined) =>
  queryOptions({
    queryKey: [...memberRoot(memberId ?? "none"), "vote", pollId ?? ""],
    queryFn: memberId && pollId ? ({ signal }) => getMyVote(pollId, { signal }) : skipToken,
    staleTime: 30_000,
  });

/**
 * When the free vote in `categoryId` opens again (a Date, or null when it's open now), and the
 * voter's VIP pass, if any.
 */
export function useMyVote(memberId: string | undefined, pollId: string | undefined, categoryId?: string) {
  const query = useQuery(myVoteQuery(memberId, pollId));
  const iso = categoryId ? query.data?.freeVotes?.[categoryId] : null;
  const next = iso ? new Date(iso) : null;
  return {
    freeVoteOpensAt: next && next > new Date() ? next : null,
    vipPass: query.data?.vip ?? null,
    loading: Boolean(memberId) && query.isPending,
  };
}

/** The free vote and the VIP recipient switch. Each refreshes the leaderboard and the voter's standing. */
export function useVoting() {
  const qc = useQueryClient();
  const refresh = () => {
    qc.invalidateQueries({ queryKey: nomineesQuery().queryKey });
    qc.invalidateQueries({ queryKey: ["member"] });
  };
  const free = useMutation({ mutationFn: castFreeVote, onSuccess: refresh });
  const recipient = useMutation({ mutationFn: setVipNominee, onSuccess: refresh });
  return {
    castFreeVote: free.mutateAsync,
    setVipNominee: recipient.mutateAsync,
    voting: free.isPending,
    switchingVip: recipient.isPending,
  };
}
