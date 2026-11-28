/* Right under every Pay button: who takes the payment, and the ways to pay. */
import { Lock } from "lucide-react";

const WAYS = ["MTN MoMo", "Airtel Money", "Visa", "Mastercard"];

export default function PayTrust() {
  return (
    <div className="flex flex-col items-center gap-2">
      <ul className="flex flex-wrap justify-center gap-1.5" aria-label="Ways to pay">
        {WAYS.map((w) => (
          <li key={w} className="rounded-md bg-surface-muted px-2 py-1 font-mono text-[0.6875rem] font-semibold uppercase tracking-wide text-muted ring-1 ring-inset ring-border">
            {w}
          </li>
        ))}
      </ul>
      <p className="flex items-center gap-1.5 text-center text-small text-muted">
        <Lock aria-hidden="true" size={13} strokeWidth={2} className="shrink-0 text-success" />
        Secure payment by PesaPal. We never see your card or PIN.
      </p>
    </div>
  );
}
