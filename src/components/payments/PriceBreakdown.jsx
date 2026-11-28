/* What the payer will be asked for: the price, the fee on top, the total. */
import { cn } from "@/utils/cn";
import { FEE_LABEL, ugx } from "@/utils/charges";

export default function PriceBreakdown({ label = "Price", charges, className }) {
  const { priceUGX, chargesUGX, totalUGX } = charges;
  return (
    <dl className={cn("flex flex-col gap-1.5 rounded-2xl bg-surface-muted px-4 py-3 text-small ring-1 ring-inset ring-border", className)}>
      <div className="flex items-baseline justify-between gap-4">
        <dt className="text-muted">{label}</dt>
        <dd className="font-mono tabular-nums text-foreground">{ugx(priceUGX)}</dd>
      </div>
      <div className="flex items-baseline justify-between gap-4">
        <dt className="text-muted" title="PesaPal's payment fee and platform maintenance">{FEE_LABEL}</dt>
        <dd className="font-mono tabular-nums text-foreground">{ugx(chargesUGX)}</dd>
      </div>
      <div className="mt-1 flex items-baseline justify-between gap-4 border-t border-dashed border-border-strong pt-2">
        <dt className="font-semibold text-foreground">Total</dt>
        <dd className="font-mono text-h4 font-bold tabular-nums text-foreground">{ugx(totalUGX)}</dd>
      </div>
    </dl>
  );
}
