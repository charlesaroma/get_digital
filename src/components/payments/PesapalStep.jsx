/* PesaPal's own payment page, inside the site's window (PesaPal supports this), so the payer never
   leaves. The window learns the outcome two ways: the return page inside the frame says PesaPal is
   done (pages/10.payment/payment-return.jsx), and the order is checked every few seconds anyway,
   which also catches a payment approved on the phone or finished in another tab. Only the
   server's answer counts. Dummy mode shows a pretend PesaPal instead of the frame. */
import { ArrowLeft, ExternalLink, LoaderCircle, Lock, Smartphone } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { isMockCheckout, PAYMENT_RETURN_MESSAGE, useCheckoutWindow } from "@/store/tanstackStore/queries/site";
import { networkFeeAllowance, ugx } from "@/utils/charges";
import MockCheckout from "./MockCheckout";

export default function PesapalStep({ titleId, checkout, onCompleted, onFailed, onBack, className = "" }) {
  const payment = useCheckoutWindow(checkout.reference);
  const [loaded, setLoaded] = useState(false);
  const mock = isMockCheckout(checkout.redirectUrl);
  const status = payment.order?.status;

  // The return page inside the frame: ask the server at once rather than wait for the next check.
  const { recheck } = payment;
  useEffect(() => {
    const onMessage = (e) => {
      if (e.origin !== window.location.origin || e.data?.type !== PAYMENT_RETURN_MESSAGE) return;
      if (e.data.reference === checkout.reference) recheck();
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [checkout.reference, recheck]);

  // Settled: hand over once.
  const settled = useRef(false);
  useEffect(() => {
    if (settled.current || !payment.order) return;
    if (status === "completed") {
      settled.current = true;
      onCompleted(payment.order);
    } else if (status === "failed" || status === "reversed") {
      settled.current = true;
      onFailed({ reference: checkout.reference, kind: checkout.kind, reason: payment.order.failReason ?? "" });
    }
  }, [status, payment.order, checkout.reference, checkout.kind, onCompleted, onFailed]);

  return (
    <div className={`flex min-h-0 flex-1 flex-col ${className}`}>
      <div className="flex items-center gap-3 border-b border-border p-4 pr-16">
        <button type="button" onClick={onBack} aria-label="Back" className="grid size-11 shrink-0 place-items-center rounded-full text-muted transition-colors hover:bg-surface-muted hover:text-foreground">
          <ArrowLeft aria-hidden="true" size={20} strokeWidth={1.75} />
        </button>
        <div className="min-w-0">
          <h2 id={titleId} className="flex items-center gap-1.5 truncate font-sans text-body font-bold text-foreground">
            <Lock aria-hidden="true" size={16} strokeWidth={2} className="shrink-0 text-success" /> Secure payment by PesaPal
          </h2>
          <p className="truncate font-mono text-small text-muted">
            {ugx(checkout.amountUGX)} · {checkout.label}
          </p>
        </div>
      </div>

      {!payment.gaveUp && (
        <p className="flex items-start gap-2 border-b border-border bg-primary-soft px-5 py-2.5 text-small leading-relaxed text-muted">
          <Smartphone aria-hidden="true" size={16} strokeWidth={1.75} className="mt-0.5 shrink-0 text-gd-yellow-700 dark:text-gd-yellow-400" />
          <span>
            <strong className="text-foreground">After you enter your number, check your phone:</strong> a prompt arrives from MTN or Airtel. Approve it with your PIN and this window updates by itself. Have at least {ugx(checkout.amountUGX + networkFeeAllowance(checkout.amountUGX))} on your phone.
          </span>
        </p>
      )}

      <div className="relative min-h-[420px] flex-1 bg-white">
        {mock ? (
          <MockCheckout checkout={checkout} status={status} />
        ) : (
          <>
            {!loaded && (
              <p role="status" className="absolute inset-0 grid place-items-center bg-surface text-small text-muted">
                <span className="flex items-center gap-3">
                  <LoaderCircle aria-hidden="true" size={20} className="animate-spin text-gd-yellow-600" /> Opening PesaPal…
                </span>
              </p>
            )}
            <iframe src={checkout.redirectUrl} title="PesaPal payment" allow="payment" onLoad={() => setLoaded(true)} className="h-full min-h-[560px] w-full border-0" />
          </>
        )}
      </div>

      <div className="flex flex-col gap-1.5 border-t border-border px-5 py-3 text-small text-muted sm:flex-row sm:items-center sm:justify-between">
        <span>{payment.gaveUp ? "PesaPal hasn't confirmed yet. If you paid, it will count as soon as it does." : "Waiting for you to approve on your phone. Keep this open; it updates by itself."}</span>
        {!mock && (
          <a href={checkout.redirectUrl} target="_blank" rel="noopener noreferrer" className="inline-flex shrink-0 items-center gap-1 font-semibold text-foreground underline underline-offset-2 hover:text-link">
            Open in a new tab <ExternalLink aria-hidden="true" size={14} />
          </a>
        )}
      </div>
    </div>
  );
}
