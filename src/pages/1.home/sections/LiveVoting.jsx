/* The open voting campaign: countdown, live totals and who leads each category, updating every
   20 seconds. Hidden when no campaign is open. */
import { ArrowRight, Crown, Zap } from "lucide-react";
import { Link } from "react-router-dom";

import { Reveal, Stagger, StaggerItem } from "@/components/motion/Reveal";
import Button from "@/components/ui/Button";
import SectionHeading from "@/components/ui/SectionHeading";
import Countdown from "@/components/vote/Countdown";
import NomineeAvatar from "@/components/vote/NomineeAvatar";
import { useNominees, usePageCopy, usePolls } from "@/store/tanstackStore/queries/site";
import { ugx } from "@/utils/charges";
import { formatCount, pollPhase } from "@/utils/format";

export default function LiveVoting() {
  const { voting } = usePageCopy("home");
  const { data: polls = [] } = usePolls();
  const { data: allNominees = [] } = useNominees();
  const open = polls.filter((p) => pollPhase(p) === "open");
  const poll = open.find((p) => p.featured) ?? open[0];
  if (!poll) return null;

  const nominees = allNominees.filter((n) => n.pollId === poll.id);
  const total = nominees.reduce((s, n) => s + n.votes, 0);
  const leaders = poll.categories
    .map((c) => {
      const list = nominees.filter((n) => n.categoryId === c.id).sort((a, b) => b.votes - a.votes);
      const catTotal = list.reduce((s, n) => s + n.votes, 0);
      return { category: c, top: list[0], share: list[0] && catTotal ? Math.round((list[0].votes / catTotal) * 100) : 0 };
    })
    .filter((l) => l.top);
  const cheapestVip = Math.min(...(poll.vip?.packages ?? []).map((p) => p.price));

  return (
    <section aria-labelledby="voting-title" className="relative overflow-hidden bg-gd-navy-950 py-16 text-white sm:py-20 lg:py-28">
      <span aria-hidden="true" className="gd-grid-bg pointer-events-none absolute inset-0 opacity-70" />
      <div className="container-gd relative">
        <Reveal>
          <SectionHeading
            id="voting-title"
            number="05"
            eyebrow={voting.eyebrow}
            title={poll.title}
            text={voting.text}
            tone="dark"
            action={
              <Button to={`/vote/${poll.slug}`} size="lg" iconRight={ArrowRight}>
                {voting.cta}
              </Button>
            }
          />
        </Reveal>

        <div className="mt-10 grid grid-cols-1 gap-5 lg:mt-14 lg:grid-cols-12 lg:gap-8">
          <Reveal delay={0.05} className="flex flex-col gap-6 rounded-2xl bg-white/5 p-6 ring-1 ring-inset ring-white/10 sm:p-7 lg:col-span-5">
            <div className="[&_.text-muted]:text-gd-navy-300 [&_.bg-surface]:bg-white/5 [&_.ring-border]:ring-white/10 [&_.text-foreground]:text-white">
              <Countdown to={poll.closesAt} compact />
            </div>
            <dl className="grid grid-cols-3 gap-4 border-t border-white/10 pt-5">
              {[
                ["Votes so far", formatCount(total)],
                ["Nominees", nominees.length],
                ["Categories", poll.categories.length],
              ].map(([label, value]) => (
                <div key={label}>
                  <dt className="text-small text-gd-navy-300">{label}</dt>
                  <dd className="mt-1 font-mono text-h4 font-semibold tabular-nums text-gd-yellow-400">{value}</dd>
                </div>
              ))}
            </dl>
            <ul className="flex flex-col gap-2 border-t border-white/10 pt-5 text-small text-gd-navy-200">
              <li className="flex items-center gap-2">
                <span className="font-mono text-label text-gd-yellow-400">01</span> {poll.freeVotes.perCategory} free vote per category, every day
              </li>
              {poll.boost?.enabled && (
                <li className="flex items-center gap-2">
                  <Zap aria-hidden="true" size={14} className="text-gd-yellow-400" /> Boost for {ugx(poll.boost.pricePerVote)} a vote
                </li>
              )}
              {poll.vip?.enabled && (
                <li className="flex items-center gap-2">
                  <Crown aria-hidden="true" size={14} className="text-gd-yellow-400" /> VIP voters from {ugx(cheapestVip)}, with a Gala ticket
                </li>
              )}
            </ul>
          </Reveal>

          <div className="lg:col-span-7">
            <p className="mb-4 flex items-center gap-2 text-small font-semibold text-gd-navy-200">
              <span className="relative flex size-2">
                <span className="absolute inline-flex size-full animate-ping rounded-full bg-gd-success-400 opacity-60 motion-reduce:animate-none" />
                <span className="relative inline-flex size-2 rounded-full bg-gd-success-400" />
              </span>
              Leading right now
            </p>
            <Stagger as="ul" className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {leaders.map(({ category, top, share }) => (
                <StaggerItem as="li" key={category.id}>
                  <Link
                    to={`/vote/${poll.slug}#${category.id}`}
                    className="group flex h-full flex-col gap-3 rounded-2xl bg-white/5 p-4 ring-1 ring-inset ring-white/10 transition-[background-color,box-shadow] duration-300 hover:bg-white/10 hover:ring-gd-yellow-500/50"
                  >
                    <span className="truncate font-mono text-label uppercase text-gd-navy-300">{category.name}</span>
                    <span className="flex items-center gap-3">
                      <NomineeAvatar nominee={top} size="sm" />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-bold">{top.name}</span>
                        <span className="block font-mono text-small tabular-nums text-gd-navy-300">{formatCount(top.votes)} votes</span>
                      </span>
                      <ArrowRight aria-hidden="true" size={16} className="shrink-0 text-gd-navy-400 transition-transform group-hover:translate-x-0.5 group-hover:text-gd-yellow-400" />
                    </span>
                    <span className="flex items-center gap-2">
                      <span className="h-1 flex-1 overflow-hidden rounded-full bg-white/10">
                        <span className="block h-full rounded-full bg-primary" style={{ width: `${share}%` }} />
                      </span>
                      <span className="font-mono text-label tabular-nums text-gd-navy-300">{share}%</span>
                    </span>
                  </Link>
                </StaggerItem>
              ))}
            </Stagger>
          </div>
        </div>
      </div>
    </section>
  );
}
