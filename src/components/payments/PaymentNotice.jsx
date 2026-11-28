/* Back from PesaPal in a full tab: the page checks the order and says where it stands. */
import { CircleAlert, CircleCheck, LoaderCircle } from "lucide-react";

import { cn } from "@/utils/cn";

export default function PaymentNotice({ payment, onDismiss, className }) {
  const status = payment.order?.status;
  const tone =
    status === "completed" ? "bg-success-soft text-success" : status === "failed" || status === "reversed" || payment.notFound ? "bg-error-soft text-error" : "bg-primary-soft text-foreground";
  const Icon = status === "completed" ? CircleCheck : status === "failed" || status === "reversed" || payment.notFound ? CircleAlert : LoaderCircle;
  const text =
    status === "completed"
      ? "Payment confirmed. Thank you!"
      : status === "failed" || status === "reversed"
        ? `Payment didn't go through${payment.order?.failReason ? `: ${payment.order.failReason}` : "."} Nothing was added.`
        : payment.notFound
          ? "We couldn't find that payment. If money left your account, contact us."
          : payment.gaveUp
            ? "PesaPal hasn't confirmed yet. If you paid, it will count as soon as it does."
            : "Confirming your payment with PesaPal…";
  return (
    <div role="status" className={cn("flex items-start gap-3 rounded-2xl px-4 py-3 text-small font-semibold", tone, className)}>
      <Icon aria-hidden="true" size={18} strokeWidth={1.75} className={cn("mt-0.5 shrink-0", Icon === LoaderCircle && "animate-spin")} />
      <span className="flex-1">{text}</span>
      {onDismiss && status && status !== "pending" && (
        <button type="button" onClick={onDismiss} className="shrink-0 underline underline-offset-2">
          Dismiss
        </button>
      )}
    </div>
  );
}
