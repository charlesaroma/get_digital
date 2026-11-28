/* PesaPal turned the payment down: why (in PesaPal's words, with what to do about it when we
   recognise the reason), the reference for support, and Try again. Nothing was added. */
import { CircleAlert, RotateCcw } from "lucide-react";

import Button from "@/components/ui/Button";
import { failureHint } from "@/utils/paymentFailure";

const WHAT = { vip: "Your VIP pass isn't active", votes: "No votes were added", ticket: "No tickets were issued" };

export default function PaymentFailedStep({ titleId, failure, onRetry, onClose }) {
  const hint = failureHint(failure.reason);
  return (
    <div className="flex flex-col items-center gap-5 p-6 pt-12 text-center sm:p-8 sm:pt-12">
      <div className="grid size-16 place-items-center rounded-2xl bg-error-soft text-error gd-hex">
        <CircleAlert aria-hidden="true" size={30} strokeWidth={1.75} />
      </div>
      <div className="flex flex-col gap-2">
        <h2 id={titleId} className="text-h3">
          Payment didn't go through
        </h2>
        <p className="text-muted">{WHAT[failure.kind] ?? "Nothing was charged"}. You can try again now.</p>
      </div>

      <div role="alert" className="w-full rounded-2xl bg-error-soft px-4 py-3 text-left text-small">
        <p className="font-semibold text-error">{failure.reason ? `PesaPal says: ${failure.reason}` : "PesaPal didn't confirm this payment."}</p>
        <p className="mt-1 text-muted">
          {hint || "Usually that's a balance that wasn't enough, a prompt that timed out or was declined, or a wrong PIN. Check your balance, then try again, or pay with another number or a card."}
        </p>
      </div>

      <div className="flex w-full flex-col gap-2">
        <Button size="lg" icon={RotateCcw} onClick={onRetry} className="w-full">
          Try again
        </Button>
        <Button variant="ghost" onClick={onClose} className="w-full">
          Close
        </Button>
      </div>

      <p className="text-small text-muted">
        If money left your account, contact us and quote <span className="font-mono font-semibold text-foreground">{failure.reference}</span>.
      </p>
    </div>
  );
}
