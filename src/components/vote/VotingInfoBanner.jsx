/* The three ways to back a nominee, at a glance, above the leaderboards. Dismissed once, it stays
   hidden in this browser. */
import { CircleCheck, Crown, X, Zap } from "lucide-react";
import { useState } from "react";

import { ugx } from "@/utils/charges";
import { cn } from "@/utils/cn";

const KEY = "gd-vote-info-dismissed";
const read = () => {
  try {
    return localStorage.getItem(KEY) === "1";
  } catch {
    return false;
  }
};

export default function VotingInfoBanner({ poll, className }) {
  const [hidden, setHidden] = useState(read);
  if (hidden) return null;
  const dismiss = () => {
    setHidden(true);
    try {
      localStorage.setItem(KEY, "1");
    } catch {
      /* stays hidden for this visit */
    }
  };
  const cheapest = Math.min(...(poll.vip?.packages ?? []).map((p) => p.price));
  const items = [
    { Icon: CircleCheck, title: `${poll.freeVotes.perCategory} free vote`, text: `Per category, ${poll.freeVotes.period === "day" ? "every day" : "for the campaign"}. Sign in with Google or Apple.` },
    poll.boost?.enabled && { Icon: Zap, title: "Boost to win", text: `Add votes for ${ugx(poll.boost.pricePerVote)} each, by mobile money or card.` },
    poll.vip?.enabled && { Icon: Crown, title: "VIP voter", text: `From ${ugx(cheapest)}: votes now, votes every day, and a Gala ticket.` },
  ].filter(Boolean);

  return (
    <aside aria-label="How to vote" className={cn("relative rounded-2xl bg-surface-muted p-5 pr-14 ring-1 ring-inset ring-border", className)}>
      <button type="button" onClick={dismiss} aria-label="Hide this" className="absolute top-2 right-2 grid size-11 place-items-center rounded-full text-muted hover:bg-surface hover:text-foreground">
        <X aria-hidden="true" size={18} strokeWidth={1.75} />
      </button>
      <ul className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {items.map(({ Icon, title, text }, i) => (
          <li key={title} className="flex gap-3">
            <span className="gd-hex grid h-9 w-10 shrink-0 place-items-center bg-gd-navy-900 text-gd-yellow-400">
              <Icon aria-hidden="true" size={17} strokeWidth={1.75} />
            </span>
            <span>
              <span className="flex items-baseline gap-2 font-bold text-foreground">
                <span className="font-mono text-label text-subtle">0{i + 1}</span>
                {title}
              </span>
              <span className="mt-0.5 block text-small text-muted">{text}</span>
            </span>
          </li>
        ))}
      </ul>
    </aside>
  );
}
