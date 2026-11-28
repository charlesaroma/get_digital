/* One campaign at /vote/:campaign. Title, banner, countdown with VIP, how votes work, then each
   category's leaderboard. Tapping a nominee opens the vote window. Upcoming campaigns list the
   categories; closed ones show the results once published. ?nominee=slug opens a nominee's window
   (shared links); ?OrderMerchantReference= is PesaPal sending a payer back in a full tab. */
import { ArrowLeft, CalendarClock, Crown, Lock, Ticket, Trophy, Vote, Zap } from "lucide-react";
import { AnimatePresence } from "motion/react";
import { useEffect, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";

import { Reveal } from "@/components/motion/Reveal";
import PaymentNotice from "@/components/payments/PaymentNotice";
import PhotoFrame from "@/components/site/PhotoFrame";
import ShareBar from "@/components/site/ShareBar";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import EmptyState from "@/components/ui/EmptyState";
import Skeleton from "@/components/ui/Skeleton";
import Countdown from "@/components/vote/Countdown";
import Leaderboard from "@/components/vote/Leaderboard";
import VipStatusCard from "@/components/vote/VipStatusCard";
import VotingInfoBanner from "@/components/vote/VotingInfoBanner";
import VoteWindow from "@/components/vote/window/VoteWindow";
import usePageMeta from "@/seo/usePageMeta";
import { useMemberAuth } from "@/store/context/MemberAuthContext";
import { useMyVote, usePaymentOrder, usePoll, usePollNominees } from "@/store/tanstackStore/queries/site";
import { ugx } from "@/utils/charges";
import { formatCount, formatDate, formatDay, formatTime, pollPhase } from "@/utils/format";

function LiveDot() {
  return (
    <span className="relative flex size-2">
      <span className="absolute inline-flex size-full animate-ping rounded-full bg-success opacity-60 motion-reduce:animate-none" />
      <span className="relative inline-flex size-2 rounded-full bg-success" />
    </span>
  );
}

export default function CampaignPage() {
  const { campaign } = useParams();
  const [params, setParams] = useSearchParams();
  const { data: poll, isPending } = usePoll(campaign);
  const { data: nominees = [] } = usePollNominees(poll?.id);
  const { member } = useMemberAuth();
  const { vipPass } = useMyVote(member?.id, poll?.id);
  const [win, setWin] = useState(null); // { nomineeId, step, signInFor }
  const phase = pollPhase(poll);
  const total = nominees.reduce((s, n) => s + n.votes, 0);
  const showCounts = Boolean(poll) && phase !== "upcoming" && (poll.showLiveCounts || poll.resultsPublished);

  // Back from PesaPal in a full tab: check the order the address names.
  const returned = params.get("OrderMerchantReference");
  const payment = usePaymentOrder(returned);
  const dismissPayment = () =>
    setParams(
      (p) => {
        p.delete("OrderMerchantReference");
        p.delete("OrderTrackingId");
        return p;
      },
      { replace: true },
    );

  // A shared nominee link: open their window once (decided while rendering), then tidy the address.
  const deepLink = params.get("nominee");
  const [handledLink, setHandledLink] = useState(null);
  if (deepLink && deepLink !== handledLink && nominees.length && phase === "open") {
    setHandledLink(deepLink);
    const n = nominees.find((x) => x.slug === deepLink);
    if (n) setWin({ nomineeId: n.id, step: "choose" });
  }
  useEffect(() => {
    if (!deepLink || deepLink !== handledLink) return;
    setParams(
      (p) => {
        p.delete("nominee");
        return p;
      },
      { replace: true },
    );
  }, [deepLink, handledLink, setParams]);

  usePageMeta({
    title: poll ? poll.title : "Vote",
    description: poll?.summary,
    jsonLd: poll && { "@context": "https://schema.org", "@type": "Event", name: poll.title, description: poll.summary, startDate: poll.opensAt, endDate: poll.closesAt, eventAttendanceMode: "https://schema.org/OnlineEventAttendanceMode", organizer: { "@type": "NGO", name: "GetDigital256", url: "https://gd256.org" } },
  });

  if (isPending) {
    return (
      <div className="container-gd flex flex-col gap-4 py-14" aria-busy="true">
        <Skeleton className="h-7 w-40 rounded-full" />
        <Skeleton className="h-14 w-3/4" />
        <Skeleton className="mt-6 aspect-[21/9] w-full rounded-2xl" />
        <Skeleton className="h-32 w-full rounded-2xl" />
      </div>
    );
  }
  if (!poll) {
    return (
      <div className="container-gd py-16">
        <EmptyState icon={Vote} title="We could not find that campaign" text="It may have ended or the link may be wrong." action={<Button to="/vote">See all campaigns</Button>} />
      </div>
    );
  }

  const cheapestVip = Math.min(...(poll.vip?.packages ?? []).map((p) => p.price));
  const open = (nomineeId, step = "choose", signInFor) => setWin({ nomineeId, step, signInFor });

  return (
    <>
      <section className="border-b border-border">
        <div className="container-gd pt-8 pb-12 sm:pt-12 lg:pb-16">
          <Link to="/vote" className="-ml-1 inline-flex min-h-11 items-center gap-2 rounded-full px-1 text-small font-semibold text-muted hover:text-foreground">
            <ArrowLeft aria-hidden="true" size={16} strokeWidth={1.75} />
            All campaigns
          </Link>

          {returned && <PaymentNotice payment={payment} onDismiss={dismissPayment} className="mt-4" />}

          <Reveal className="mt-6">
            <div className="flex flex-wrap items-center gap-2">
              {phase === "open" && (
                <Badge tone="success">
                  <LiveDot /> Live
                </Badge>
              )}
              {phase === "upcoming" && <Badge tone="info">Opens {formatDate(poll.opensAt)}</Badge>}
              {phase === "closed" && <Badge>{poll.resultsPublished ? "Final results" : "Voting ended, results coming"}</Badge>}
              <span className="font-mono text-small text-muted">
                {poll.categories.length} categories · {nominees.length} nominees
                {showCounts && ` · ${formatCount(total)} votes`}
              </span>
            </div>
            <h1 className="mt-4 max-w-[22ch] text-h1">{poll.title}</h1>
            <p className="mt-4 max-w-[64ch] text-body-lg text-muted">{poll.description}</p>
          </Reveal>

          <Reveal variant="media" delay={0.05} className="relative mt-8">
            <PhotoFrame src={poll.image} alt={poll.imageAlt ?? ""} caption={`Campaign photo: ${poll.title}`} ratio="21 / 9" priority className="max-sm:aspect-[16/10]!" />
            {phase === "closed" && (
              <div className="absolute inset-0 grid place-items-center rounded-2xl bg-gd-navy-950/55 backdrop-blur-[2px]">
                <span className="flex items-center gap-2 rounded-full bg-gd-navy-950/80 px-4 py-2 font-mono text-small font-semibold text-white ring-1 ring-white/15">
                  <Lock aria-hidden="true" size={15} strokeWidth={2} /> Voting ended
                </span>
              </div>
            )}
          </Reveal>

          <div className="mt-6 grid grid-cols-1 gap-4 lg:grid-cols-3">
            <Reveal delay={0.08} className="flex flex-col gap-5 rounded-2xl bg-surface p-5 ring-1 ring-inset ring-border sm:p-6 lg:col-span-2">
              {phase === "open" && <Countdown to={poll.closesAt} compact />}
              {phase === "upcoming" && <Countdown to={poll.opensAt} label="Voting opens in" compact />}
              {phase === "closed" && (
                <p className="flex items-start gap-3 text-muted">
                  <CalendarClock aria-hidden="true" size={20} strokeWidth={1.75} className="mt-0.5 shrink-0" />
                  Voting closed on {formatDay(poll.closesAt)} at {formatTime(poll.closesAt)} EAT.
                </p>
              )}
              {phase === "open" && (poll.vip?.enabled || poll.boost?.enabled) && (
                <div className="flex flex-col gap-3 border-t border-border pt-5">
                  {vipPass ? (
                    <VipStatusCard pass={vipPass} />
                  ) : (
                    <>
                      <div className="flex flex-col gap-2 sm:flex-row">
                        {poll.vip?.enabled && (
                          <button
                            type="button"
                            onClick={() => open(null, "vip")}
                            className="group relative inline-flex min-h-12 flex-1 items-center justify-center gap-2 overflow-hidden rounded-full bg-gd-navy-950 px-5 font-semibold text-white ring-1 ring-gd-yellow-500/50 transition-[box-shadow,transform] duration-200 ease-brand hover:ring-gd-yellow-500 active:scale-[0.98]"
                          >
                            <span aria-hidden="true" className="gd-sheen absolute inset-0" />
                            <Crown aria-hidden="true" size={18} strokeWidth={1.75} className="text-gd-yellow-400" />
                            <span className="relative">Become a VIP voter · from {ugx(cheapestVip)}</span>
                          </button>
                        )}
                        {poll.boost?.enabled && (
                          <Button variant="outline" icon={Zap} href="#nominees">
                            Boost a nominee
                          </Button>
                        )}
                      </div>
                      {poll.vip?.enabled && (
                        <button type="button" onClick={() => open(null, "signin", "status")} className="self-center text-small font-semibold text-muted underline underline-offset-2 hover:text-foreground sm:self-start">
                          Already a VIP voter? Sign in
                        </button>
                      )}
                    </>
                  )}
                </div>
              )}
            </Reveal>
            <Reveal delay={0.12} className="rounded-2xl bg-surface p-5 ring-1 ring-inset ring-border sm:p-6">
              <ShareBar path={`/vote/${poll.slug}`} title={poll.title} text={`${poll.title}: ${poll.summary}`} label="Share this campaign" />
              <p className="mt-4 border-t border-border pt-4 text-small text-muted">Results announced {formatDate(poll.resultsAt)}.</p>
            </Reveal>
          </div>

          {phase === "open" && <VotingInfoBanner poll={poll} className="mt-6" />}
        </div>
      </section>

      {poll.categories.length > 1 && (
        <nav aria-label="Categories" className="sticky top-16 z-20 border-b border-border bg-background/90 backdrop-blur lg:top-[4.5rem]">
          <ul className="container-gd flex gap-2 overflow-x-auto py-3 [scrollbar-width:none]">
            {poll.categories.map((c) => (
              <li key={c.id} className="shrink-0">
                <a href={`#${c.id}`} className="inline-flex min-h-11 items-center rounded-full border border-border-strong bg-surface px-4 text-small font-semibold text-foreground hover:bg-surface-muted">
                  {c.name}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      )}

      <div id="nominees" className="container-gd flex scroll-mt-32 flex-col gap-14 py-12 sm:py-16">
        {phase === "open" && <p className="-mb-6 font-mono text-small text-muted">Tap a nominee to vote, boost or become a VIP voter.</p>}
        {poll.categories.map((c) => {
          const list = nominees.filter((n) => n.categoryId === c.id).sort((a, b) => (showCounts ? b.votes - a.votes : a.position - b.position));
          const catTotal = list.reduce((s, n) => s + n.votes, 0);
          return (
            <section key={c.id} id={c.id} aria-labelledby={`${c.id}-title`} className="scroll-mt-40">
              <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
                <div>
                  <h2 id={`${c.id}-title`} className="text-h3">
                    {c.name}
                  </h2>
                  <p className="mt-1 text-muted">{c.description}</p>
                </div>
                {showCounts && <p className="font-mono text-small tabular-nums text-muted">{formatCount(catTotal)} votes</p>}
              </div>
              {list.length ? (
                <Leaderboard
                  nominees={list}
                  showCounts={showCounts}
                  canVote={phase === "open"}
                  hrefFor={(n) => `/vote/${poll.slug}/${n.slug}`}
                  isWinner={(n) => phase === "closed" && poll.resultsPublished && n.winner}
                  onVote={(n) => open(n.id)}
                />
              ) : (
                <p className="mt-6 rounded-2xl border border-dashed border-border-strong p-6 text-muted">Nominees are announced when voting opens.</p>
              )}
            </section>
          );
        })}

        {poll.eventSlug && (
          <aside className="flex flex-col gap-4 rounded-2xl bg-gd-stone-100 p-6 ring-1 ring-inset ring-border sm:flex-row sm:items-center sm:p-8 dark:bg-gd-navy-900">
            <Trophy aria-hidden="true" size={28} strokeWidth={1.75} className="shrink-0 text-gd-yellow-600" />
            <div className="flex-1">
              <h2 className="text-h4">Be there when the winners are announced</h2>
              <p className="mt-1 text-muted">Tickets for the Gala Night on {formatDate(poll.resultsAt)} are on sale now. VIP voters get one free.</p>
            </div>
            <Button to={`/tickets/${poll.eventSlug}`} variant="outline" icon={Ticket}>
              Get tickets
            </Button>
          </aside>
        )}
      </div>

      <AnimatePresence>
        {win && (
          <VoteWindow
            key="vote-window"
            poll={poll}
            nominees={nominees}
            nomineeId={win.nomineeId}
            initialStep={win.step}
            initialSignInFor={win.signInFor}
            showCounts={showCounts}
            onClose={() => setWin(null)}
          />
        )}
      </AnimatePresence>
    </>
  );
}
