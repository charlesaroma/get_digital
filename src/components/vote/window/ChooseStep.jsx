/* 1. Choose: the nominee, then Vote (free, once a day per category), Boost or Become a VIP voter. */
import { CircleCheck, Clock, Crown, Repeat, Zap } from "lucide-react";

import ShareBar from "@/components/site/ShareBar";
import Button from "@/components/ui/Button";
import { AppleLogo, GoogleLogo } from "@/components/ui/ProviderLogos";
import { ugx } from "@/utils/charges";
import { formatCount } from "@/utils/format";
import { ErrorLine, PhotoHeader } from "./parts";
import { nextVoteLabel } from "./stepLayout";

/** A VIP voter's pass: whose daily votes, how far along, and a switch to this nominee. */
function VipPassPanel({ nominee, pass, switching, onSwitch }) {
  const elsewhere = pass.running && pass.nomineeId !== nominee.id;
  return (
    <div className="flex flex-col gap-2 rounded-2xl bg-primary-soft px-4 py-3 text-small ring-1 ring-inset ring-gd-yellow-300 dark:ring-gd-yellow-800">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="flex items-center gap-1.5 font-bold text-foreground">
          <Crown aria-hidden="true" size={16} strokeWidth={2} className="text-gd-yellow-600" /> {pass.packageName} · {pass.dailyVotes} votes a day
        </span>
        {pass.ticketCode && <span className="rounded-md bg-gd-navy-900 px-2 py-0.5 font-mono text-[0.6875rem] font-bold tracking-wider text-gd-yellow-400">{pass.ticketCode}</span>}
      </div>
      <p className="leading-relaxed text-muted">
        {pass.running ? (
          <>
            {pass.nomineeName ? (
              <>
                {pass.dailyVotes} votes go to <strong className="text-foreground">{pass.nomineeName}</strong> every day.
              </>
            ) : (
              "Choose who gets your daily votes."
            )}{" "}
            Day {pass.day} · {formatCount(pass.votesGiven)} votes so far
            {pass.nextCreditAt && ` · next ${nextVoteLabel(new Date(pass.nextCreditAt))}`}
          </>
        ) : (
          <>Voting has closed: your daily votes are done. {formatCount(pass.votesGiven)} votes given.</>
        )}
      </p>
      {elsewhere && (
        <Button variant="outline" size="sm" icon={switching ? undefined : Repeat} loading={switching} onClick={onSwitch} className="w-full">
          Send my daily votes to {nominee.name}
        </Button>
      )}
    </div>
  );
}

export default function ChooseStep({ titleId, poll, nominee, category, showCounts, member, vipPass, freeVoteOpensAt, voting, switchingVip, error, onFreeVote, onBuy, onVip, onSwitchVip, onSignOut }) {
  const ProviderLogo = member?.provider === "apple" ? AppleLogo : GoogleLogo;
  const cheapest = Math.min(...(poll.vip?.packages ?? []).map((p) => p.price));

  return (
    <>
      <PhotoHeader nominee={nominee} />
      <div className="flex flex-col gap-5 p-6 pt-2">
        <div className="text-center">
          <p className="eyebrow text-gd-yellow-700 dark:text-gd-yellow-400">{category?.name ?? poll.title}</p>
          <h2 id={titleId} className="mt-1 text-h3">
            {nominee.name}
          </h2>
          {showCounts && (
            <p className="mt-1 text-muted">
              <span className="font-mono font-bold tabular-nums text-foreground">{formatCount(nominee.votes)}</span> votes so far
            </p>
          )}
        </div>

        <ErrorLine error={error} />

        <div className="flex flex-col gap-3">
          {vipPass && <VipPassPanel nominee={nominee} pass={vipPass} switching={switchingVip} onSwitch={onSwitchVip} />}

          {freeVoteOpensAt ? (
            <p className="flex items-center justify-center gap-2 rounded-2xl bg-surface-muted px-4 py-3.5 text-small text-muted ring-1 ring-inset ring-border">
              <Clock aria-hidden="true" size={16} strokeWidth={1.75} className="text-gd-yellow-600" />
              Free vote used. Next one {nextVoteLabel(freeVoteOpensAt)} EAT
            </p>
          ) : (
            <Button size="lg" variant="secondary" onClick={onFreeVote} loading={voting} icon={CircleCheck}>
              {voting ? "Counting your vote…" : "Vote free"}
            </Button>
          )}

          {poll.boost?.enabled && (
            <Button size="lg" icon={Zap} onClick={onBuy}>
              Boost / Buy votes
            </Button>
          )}

          {poll.vip?.enabled && !vipPass && (
            <button
              type="button"
              onClick={onVip}
              className="group relative inline-flex min-h-14 items-center justify-center gap-2 overflow-hidden rounded-full bg-gd-navy-950 px-7 font-semibold text-white ring-1 ring-gd-yellow-500/50 transition-[box-shadow,transform] duration-200 ease-brand hover:ring-gd-yellow-500 active:scale-[0.98]"
            >
              <span aria-hidden="true" className="gd-sheen absolute inset-0" />
              <Crown aria-hidden="true" size={18} strokeWidth={1.75} className="text-gd-yellow-400" />
              <span className="relative">Become a VIP voter · from {ugx(cheapest)}</span>
            </button>
          )}

          <p className="text-center text-small text-muted">
            {poll.freeVotes.perCategory} free vote per category {poll.freeVotes.period === "day" ? "every day" : "for the whole campaign"}. VIP voters get extra votes every day and a Gala ticket.
          </p>
        </div>

        {member && (
          <p className="flex flex-wrap items-center justify-center gap-2 text-small text-muted">
            <ProviderLogo className="size-3.5" />
            Voting as {member.email}
            <button type="button" onClick={onSignOut} className="font-semibold text-foreground underline underline-offset-2 hover:text-link">
              Not you?
            </button>
          </p>
        )}

        <hr className="border-border" />
        <ShareBar path={`/vote/${poll.slug}/${nominee.slug}`} title={`Vote for ${nominee.name}`} text={`Vote for ${nominee.name} in ${poll.title}. Voting is free:`} label={`Ask friends to vote for ${nominee.name.split(" ")[0]}`} />
      </div>
    </>
  );
}
