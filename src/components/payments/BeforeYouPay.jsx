/* Above every Pay button: how much to have on the phone (the total plus what MTN or Airtel may
   charge on top), and the three steps on PesaPal's page, ending with the one people miss. */
import { ChevronDown, Smartphone } from "lucide-react";
import { useId, useState } from "react";

import { cn } from "@/utils/cn";
import { networkFeeAllowance, ugx } from "@/utils/charges";

const STEPS = ["Choose MTN MoMo, Airtel Money or card", "Enter your mobile money number", "Approve the prompt on your phone with your PIN"];

export default function BeforeYouPay({ totalUGX, className }) {
  const extra = networkFeeAllowance(totalUGX);
  const [open, setOpen] = useState(false);
  const moreId = useId();
  return (
    <div className={cn("flex flex-col gap-3 rounded-2xl bg-primary-soft px-4 py-3 text-left text-small ring-1 ring-inset ring-gd-yellow-300 dark:ring-gd-yellow-800", className)}>
      <div className="flex items-start gap-2.5">
        <Smartphone aria-hidden="true" size={18} strokeWidth={1.75} className="mt-0.5 shrink-0 text-gd-yellow-700 dark:text-gd-yellow-400" />
        <div className="min-w-0 text-muted">
          <strong className="block text-foreground">Have at least {ugx(totalUGX + extra)} on your phone</strong>
          <span className="text-small">
            Total + about {ugx(extra)} network fee ·{" "}
            <button type="button" aria-expanded={open} aria-controls={moreId} onClick={() => setOpen((o) => !o)} className="inline-flex items-center gap-0.5 font-semibold text-foreground underline-offset-2 hover:underline">
              {open ? "Show less" : "Read more"}
              <ChevronDown aria-hidden="true" size={14} className={cn("transition-transform", open && "rotate-180")} />
            </button>
          </span>
          {open && (
            <p id={moreId} className="mt-2 leading-relaxed">
              {ugx(totalUGX)} is this payment. MTN or Airtel may also charge about {ugx(extra)} as their own transaction fee: it goes to your network, not to us. Paying by card? Just the total.
            </p>
          )}
        </div>
      </div>
      <ol className="flex flex-col gap-1.5 text-muted">
        {STEPS.map((step, i) => (
          <li key={step} className="flex items-center gap-2.5">
            <span className="grid size-5 shrink-0 place-items-center rounded-md bg-gd-navy-900 font-mono text-[0.6875rem] font-bold text-gd-yellow-400">{i + 1}</span>
            <span className={i === STEPS.length - 1 ? "font-semibold text-foreground" : undefined}>{step}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}
