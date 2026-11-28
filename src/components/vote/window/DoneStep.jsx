/* 5. Done: the vote counted, votes added, or the VIP pass with its Gala ticket code. */
import { CircleCheck, Crown, Ticket, Zap } from "lucide-react";

import ShareBar from "@/components/site/ShareBar";
import Button from "@/components/ui/Button";
import NomineeAvatar from "@/components/vote/NomineeAvatar";
import { cn } from "@/utils/cn";
import { formatCount } from "@/utils/format";
import { nextVoteLabel } from "./stepLayout";

export default function DoneStep({ titleId, poll, nominee, done, showCounts, freeVoteOpensAt, canBoost, onBuyMore, onClose }) {
  const isVip = done.kind === "vip";
  const isFree = done.kind === "free";
  const first = nominee.name.split(" ")[0];

  return (
    <div className="flex flex-col items-center gap-5 p-6 pt-10 text-center">
      <div className="gd-pop relative">
        <NomineeAvatar nominee={nominee} size="lg" className={cn("ring-4", isVip ? "ring-gd-yellow-500/60" : "ring-success/30")} />
        <span className={cn("absolute -right-2 -bottom-2 grid size-10 place-items-center rounded-full ring-4 ring-surface", isVip ? "bg-primary text-gd-navy-900" : "bg-success text-white")}>
          {isVip ? <Crown aria-hidden="true" size={20} strokeWidth={2} /> : <CircleCheck aria-hidden="true" size={20} strokeWidth={2} />}
        </span>
      </div>

      <div role="status">
        <p className="eyebrow text-success">{isVip ? "Payment confirmed" : isFree ? "Vote recorded" : "Payment confirmed"}</p>
        <h2 id={titleId} className="mt-1 text-h3">
          {isVip ? "You're a VIP voter!" : isFree ? "Vote counted" : `${formatCount(done.votes)} votes added`}
        </h2>
        {showCounts && (
          <p className="mt-1 text-muted">
            {nominee.name} now has <span className="font-mono font-bold tabular-nums text-foreground">{formatCount(nominee.votes)}</span> votes.
          </p>
        )}
        {isFree && freeVoteOpensAt && <p className="mt-2 text-small text-muted">Your next free vote in this category opens {nextVoteLabel(freeVoteOpensAt)} EAT.</p>}
        {done.reference && !isFree && <p className="mt-2 font-mono text-small text-muted">Ref {done.reference}</p>}
      </div>

      {isVip && (
        <>
          <p className="rounded-2xl bg-primary-soft px-4 py-3 text-left text-small leading-relaxed text-muted ring-1 ring-inset ring-gd-yellow-300 dark:ring-gd-yellow-800">
            {formatCount(done.votes)} votes went to {nominee.name} now, and{" "}
            <strong className="text-foreground">{done.dailyVotes ?? "extra"} more go to them automatically every day</strong> until voting closes. You don't need to come back to vote.
          </p>
          <div className="w-full overflow-hidden rounded-2xl bg-gd-navy-950 text-left text-white">
            <div className="flex items-center gap-2 border-b border-dashed border-gd-navy-600 px-4 py-3">
              <Ticket aria-hidden="true" size={16} strokeWidth={1.75} className="text-gd-yellow-400" />
              <span className="text-small font-bold">Your Gala Night ticket</span>
            </div>
            <div className="flex items-center justify-between gap-3 px-4 py-3">
              <span className="font-mono text-body font-bold tracking-[0.12em] text-gd-yellow-400">{done.ticketCode || "Issuing…"}</span>
              <span className="font-mono text-label uppercase text-gd-navy-300">VIP pass</span>
            </div>
            <p className="px-4 pb-3 text-small text-gd-navy-300">Show this code at the door. It's also kept with your account.</p>
          </div>
        </>
      )}

      <div className="w-full rounded-2xl bg-surface-muted p-4 text-left">
        <ShareBar path={`/vote/${poll.slug}/${nominee.slug}`} title={`Vote for ${nominee.name}`} text={`I just voted for ${nominee.name} in ${poll.title}. Vote free:`} label={`Ask friends to vote for ${first} too`} />
      </div>

      <div className="flex w-full flex-col gap-2 sm:flex-row">
        {canBoost && (
          <Button variant="outline" icon={Zap} onClick={onBuyMore} className="flex-1">
            Boost / Buy more
          </Button>
        )}
        <Button onClick={onClose} className="flex-1">
          Done
        </Button>
      </div>
    </div>
  );
}
