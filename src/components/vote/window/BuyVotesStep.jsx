/* 3. Buy votes: any number, then pay on PesaPal's own page (MTN MoMo, Airtel Money or card).
   No phone or card field lives here: payment details never touch our pages. */
import { Lock } from "lucide-react";
import { useState } from "react";

import BeforeYouPay from "@/components/payments/BeforeYouPay";
import PayTrust from "@/components/payments/PayTrust";
import PriceBreakdown from "@/components/payments/PriceBreakdown";
import Button from "@/components/ui/Button";
import { useCharges } from "@/store/tanstackStore/queries/site";
import { FEE_NOTE, ugx } from "@/utils/charges";
import { cn } from "@/utils/cn";
import { formatCount } from "@/utils/format";
import { ErrorLine, MiniHeader, StepLabel, Stepper } from "./parts";
import { STEP_BODY } from "./stepLayout";

export default function BuyVotesStep({ titleId, poll, nominee, buying, error, onBuy, onBack }) {
  const { pricePerVote: price = 500, min = 1, max = 10000, quick = [10, 50, 100, 500] } = poll.boost;
  const [text, setText] = useState(String(quick[1] ?? 50));
  const votes = Number(text);
  const valid = Number.isInteger(votes) && votes >= min && votes <= max;
  const charges = useCharges(valid ? votes * price : 0);

  return (
    <>
      <MiniHeader titleId={titleId} nominee={nominee} title="Boost with votes" onBack={onBack} backDisabled={buying} />
      <div className={STEP_BODY}>
        <div className="grid gap-6 p-6 lg:grid-cols-2">
          <div className="min-w-0">
            <StepLabel n={1} htmlFor="vote-count">
              How many votes?
            </StepLabel>
            <div className="mb-3 grid grid-cols-4 gap-2">
              {quick.map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setText(String(n))}
                  disabled={buying}
                  aria-pressed={votes === n}
                  className={cn(
                    "min-h-11 rounded-xl font-mono text-small font-bold tabular-nums ring-1 ring-inset transition-colors disabled:opacity-40",
                    votes === n ? "bg-primary text-primary-foreground ring-gd-yellow-600" : "bg-surface-muted text-muted ring-border hover:text-foreground hover:ring-border-strong",
                  )}
                >
                  {formatCount(n)}
                </button>
              ))}
            </div>
            <Stepper id="vote-count" value={text} onChange={setText} min={min} max={max} disabled={buying} invalid={!valid} describedBy="vote-count-hint" label="vote" />
            <p id="vote-count-hint" className={cn("mt-2 text-center text-small", valid ? "text-muted" : "font-semibold text-error")}>
              {valid ? `${ugx(price)} a vote, ${FEE_NOTE}` : `Enter a number from ${formatCount(min)} to ${formatCount(max)}`}
            </p>
          </div>

          <div className="flex min-w-0 flex-col gap-5">
            <div>
              <StepLabel n={2} as="p">
                Check and pay
              </StepLabel>
              {valid ? (
                <PriceBreakdown label={`${formatCount(votes)} vote${votes === 1 ? "" : "s"}`} charges={charges} />
              ) : (
                <div className="flex items-baseline justify-between rounded-2xl bg-surface-muted px-4 py-3 ring-1 ring-inset ring-border">
                  <span className="text-small text-muted">Total</span>
                  <span className="font-mono text-h4 font-bold">–</span>
                </div>
              )}
            </div>
            {valid && <BeforeYouPay totalUGX={charges.totalUGX} />}
            <ErrorLine error={error} />
            <p className="text-center text-small text-muted">All vote purchases are final and non-refundable.</p>
            <Button size="lg" icon={Lock} loading={buying} disabled={!valid} onClick={() => onBuy(votes, charges.totalUGX)} className="w-full">
              {buying ? "Opening PesaPal…" : valid ? `Pay ${ugx(charges.totalUGX)} with PesaPal` : "Pay with PesaPal"}
            </Button>
            <PayTrust />
          </div>
        </div>
      </div>
    </>
  );
}
