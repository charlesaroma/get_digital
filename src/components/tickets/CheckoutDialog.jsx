/* Checkout for tickets, in steps inside one popup:
 *   details → pay (PesaPal, inside the popup) → done (ticket passes, receipt)
 *   details → done                               free tickets skip payment
 *   pay → failed → (try again) details           PesaPal turned it down
 * `returnedReference`: PesaPal sent the payer back in a full tab; the popup confirms that order.
 * The server confirms seats and payment and emails the tickets. */
import { CircleAlert, LoaderCircle, Lock, ShieldCheck } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useCallback, useEffect, useId, useState } from "react";
import { Link } from "react-router-dom";

import { EASE } from "@/components/motion/ease";
import BeforeYouPay from "@/components/payments/BeforeYouPay";
import PaymentFailedStep from "@/components/payments/PaymentFailedStep";
import PayTrust from "@/components/payments/PayTrust";
import PesapalStep from "@/components/payments/PesapalStep";
import PriceBreakdown from "@/components/payments/PriceBreakdown";
import Button from "@/components/ui/Button";
import Modal from "@/components/ui/Modal";
import { useCharges, useCreateOrder, useCreateTicketOrder, usePaymentOrder } from "@/store/tanstackStore/queries/site";
import { ugx } from "@/utils/charges";
import { cn } from "@/utils/cn";
import { formatMoney } from "@/utils/format";
import IssuedTickets from "./IssuedTickets";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const UG_PHONE = /^(\+?256|0)7\d{8}$/;
const clean = (v) => v.replace(/[\s()-]/g, "");
const input =
  "h-12 w-full rounded-md border border-border-strong bg-surface px-4 text-body text-foreground placeholder:text-subtle transition-[border-color,box-shadow] hover:border-foreground/40 focus:border-foreground focus:outline-none focus-visible:ring-4 focus-visible:ring-gd-yellow-500/35 aria-[invalid=true]:border-error";

const TITLES = { details: "Get your tickets", confirm: "Confirming your payment", failed: "Payment didn't go through", done: "You're in!" };

export default function CheckoutDialog({ open, ...rest }) {
  // A fresh checkout each time it opens.
  return open ? <Flow {...rest} /> : null;
}

function Flow({ onClose, event, types, quantities, returnedReference }) {
  const [step, setStep] = useState(returnedReference ? "confirm" : "details");
  const [checkout, setCheckout] = useState(null);
  const [failure, setFailure] = useState(null);
  const [issued, setIssued] = useState(null); // { reference, tickets, email, buyerName, amountUGX, chargesUGX, paidAt }
  const titleId = useId();

  const lines = types.filter((t) => (quantities[t.id] ?? 0) > 0).map((t) => ({ type: t, quantity: quantities[t.id] }));

  const onPaid = useCallback((order) => {
    setIssued({ reference: order.reference, tickets: order.tickets ?? [], email: order.email, buyerName: order.buyerName, amountUGX: order.amountUGX, chargesUGX: order.chargesUGX, paidAt: order.paidAt });
    setCheckout(null);
    setStep("done");
  }, []);
  const onFailed = useCallback((f) => {
    setCheckout(null);
    setFailure(f);
    setStep("failed");
  }, []);

  const bare = step === "pay";
  const wide = step === "pay" || step === "done";

  let body;
  if (step === "details") {
    body = (
      <Details
        event={event}
        lines={lines}
        onCheckout={(c) => {
          setCheckout(c);
          setStep("pay");
        }}
        onIssued={(i) => {
          setIssued(i);
          setStep("done");
        }}
      />
    );
  } else if (step === "pay" && checkout) {
    body = <PesapalStep titleId={titleId} checkout={checkout} onCompleted={onPaid} onFailed={onFailed} onBack={() => setStep("details")} className="h-[min(88dvh,760px)]" />;
  } else if (step === "confirm") {
    body = <Confirm reference={returnedReference} onCompleted={onPaid} onFailed={onFailed} />;
  } else if (step === "failed" && failure) {
    body = <PaymentFailedStep titleId={titleId} failure={failure} onRetry={() => setStep("details")} onClose={onClose} />;
  } else if (step === "done" && issued) {
    body = <IssuedTickets issued={issued} event={event} types={types} onClose={onClose} />;
  }

  return (
    <Modal open onClose={onClose} title={TITLES[step] ?? "Pay for your tickets"} description={step === "details" ? event.title : undefined} size={wide ? "lg" : "md"} bare={bare}>
      <AnimatePresence mode="wait" initial={false}>
        <motion.div key={step} initial={{ opacity: 0, x: 14 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -14 }} transition={{ duration: 0.18, ease: EASE }} className={cn(bare && "flex min-h-0 flex-1 flex-col")}>
          {body}
        </motion.div>
      </AnimatePresence>
    </Modal>
  );
}

/** Back from PesaPal in a full tab: check the order until it settles. */
function Confirm({ reference, onCompleted, onFailed }) {
  const payment = usePaymentOrder(reference);
  const status = payment.order?.status;
  useEffect(() => {
    if (status === "completed") onCompleted(payment.order);
    else if (status === "failed" || status === "reversed") onFailed({ reference, kind: "ticket", reason: payment.order.failReason ?? "" });
  }, [status, payment.order, reference, onCompleted, onFailed]);
  return (
    <div role="status" className="flex flex-col items-center gap-4 py-8 text-center">
      {payment.notFound ? <CircleAlert aria-hidden="true" size={40} className="text-error" /> : <LoaderCircle aria-hidden="true" size={40} className="animate-spin text-gd-yellow-600" />}
      <p className="max-w-[40ch] text-muted">
        {payment.notFound
          ? "We couldn't find that payment. If money left your account, contact us."
          : payment.gaveUp
            ? "PesaPal hasn't confirmed yet. If you paid, your tickets are emailed as soon as it does."
            : "Checking with PesaPal. This takes a few seconds."}
      </p>
      <p className="font-mono text-small text-muted">Ref {reference}</p>
    </div>
  );
}

function Details({ event, lines, onCheckout, onIssued }) {
  const free = useCreateTicketOrder();
  const paid = useCreateOrder();
  const subtotal = lines.reduce((s, l) => s + l.type.price * l.quantity, 0);
  const count = lines.reduce((s, l) => s + l.quantity, 0);
  const charges = useCharges(subtotal);
  const [v, setV] = useState({ name: "", email: "", phone: "", consent: false });
  const [submitted, setSubmitted] = useState(false);
  const ids = { name: useId(), email: useId(), phone: useId() };
  const errors = (() => {
    const e = {};
    if (v.name.trim().length < 2) e.name = "Enter the name for the tickets.";
    if (!EMAIL.test(v.email.trim())) e.email = "Enter your email. Your tickets are sent here.";
    if (!UG_PHONE.test(clean(v.phone))) e.phone = "Enter a Ugandan mobile number, for example 0772 123 456.";
    if (!v.consent) e.consent = "Please agree to the Ticket Terms.";
    return e;
  })();
  const err = (k) => (submitted ? errors[k] : "");
  const set = (k) => (e) => setV((s) => ({ ...s, [k]: e.target.type === "checkbox" ? e.target.checked : e.target.value }));
  const busy = free.isPending || paid.isPending;
  const failed = free.error || paid.error;

  const submit = async (e) => {
    e.preventDefault();
    setSubmitted(true);
    if (Object.keys(errors).length || busy) return;
    const items = lines.map((l) => ({ ticketTypeId: l.type.id, quantity: l.quantity }));
    const buyer = { name: v.name.trim(), email: v.email.trim(), phone: clean(v.phone) };
    try {
      if (subtotal === 0) {
        const order = await free.mutateAsync({ eventId: event.id, items, ...buyer, consent: v.consent });
        onIssued({ reference: order.reference, tickets: order.tickets, email: order.email, buyerName: order.name, amountUGX: 0, chargesUGX: 0, paidAt: order.createdAt });
      } else {
        const res = await paid.mutateAsync({ kind: "ticket", eventId: event.id, items, buyer, consent: v.consent });
        onCheckout({ ...res, kind: "ticket", amountUGX: charges.totalUGX, label: `${count} ${count === 1 ? "ticket" : "tickets"} · ${event.title}` });
      }
    } catch {
      /* shown below */
    }
  };

  return (
    <form noValidate className="flex flex-col gap-6" onSubmit={submit}>
      {failed && (
        <p role="alert" className="flex items-start gap-2 rounded-xl bg-error-soft p-4 text-small font-semibold text-error">
          <CircleAlert aria-hidden="true" size={18} strokeWidth={1.75} className="mt-0.5 shrink-0" />
          {failed.message || "We could not complete your booking. Try again."}
        </p>
      )}

      <section aria-label="Your tickets" className="flex flex-col gap-2">
        <p className="flex items-center gap-2 text-small font-semibold">
          <span className="font-mono text-label text-gd-yellow-700 dark:text-gd-yellow-400">01</span> Your tickets
        </p>
        <ul className="flex flex-col gap-2 rounded-2xl bg-surface-muted p-4 ring-1 ring-inset ring-border">
          {lines.map((l) => (
            <li key={l.type.id} className="flex justify-between gap-4 text-small">
              <span>
                <span className="font-mono tabular-nums">{l.quantity} ×</span> {l.type.name}
              </span>
              <span className="font-mono tabular-nums">{formatMoney(l.type.price * l.quantity)}</span>
            </li>
          ))}
        </ul>
        {subtotal > 0 && <PriceBreakdown label="Tickets" charges={charges} />}
      </section>

      <section aria-label="Your details" className="flex flex-col gap-4">
        <p className="flex items-center gap-2 text-small font-semibold">
          <span className="font-mono text-label text-gd-yellow-700 dark:text-gd-yellow-400">02</span> Your details
        </p>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Text id={ids.name} label="Full name" value={v.name} onChange={set("name")} error={err("name")} autoComplete="name" />
          <Text id={ids.email} label="Email" type="email" value={v.email} onChange={set("email")} error={err("email")} autoComplete="email" placeholder="name@gmail.com" />
        </div>
        <Text id={ids.phone} label="Phone (WhatsApp)" type="tel" value={v.phone} onChange={set("phone")} error={err("phone")} autoComplete="tel" placeholder="0772 123 456" />
        <div className="flex flex-col gap-2">
          <label className="flex min-h-11 items-start gap-3 text-small">
            <input type="checkbox" checked={v.consent} onChange={set("consent")} className="mt-0.5 size-5 shrink-0 accent-gd-navy-900" />
            <span>
              I agree to the{" "}
              <Link to="/ticket-terms" target="_blank" className="font-semibold text-link underline-offset-4 hover:underline">
                Ticket Terms and Refunds
              </Link>{" "}
              and the{" "}
              <Link to="/privacy" target="_blank" className="font-semibold text-link underline-offset-4 hover:underline">
                Privacy Policy
              </Link>
              .
            </span>
          </label>
          {err("consent") && <p className="text-small font-semibold text-error">{err("consent")}</p>}
        </div>
      </section>

      {subtotal > 0 && <BeforeYouPay totalUGX={charges.totalUGX} />}

      <Button type="submit" size="lg" icon={subtotal ? Lock : undefined} loading={busy} className="w-full">
        {busy ? (subtotal ? "Opening PesaPal…" : "Booking your seats…") : subtotal ? `Pay ${ugx(charges.totalUGX)} with PesaPal` : count === 1 ? "Book my free seat" : `Book ${count} free seats`}
      </Button>
      {subtotal > 0 ? (
        <PayTrust />
      ) : (
        <p className="flex items-start gap-2 text-small text-muted">
          <ShieldCheck aria-hidden="true" size={18} strokeWidth={1.75} className="mt-0.5 shrink-0 text-success" />
          Free tickets are emailed to you straight away.
        </p>
      )}
    </form>
  );
}

function Text({ id, label, error, ...rest }) {
  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={id} className="text-small font-semibold text-foreground">
        {label}
      </label>
      <input id={id} className={input} aria-invalid={error ? true : undefined} aria-describedby={error ? `${id}-error` : undefined} {...rest} />
      {error && (
        <p id={`${id}-error`} className="text-small font-semibold text-error">
          {error}
        </p>
      )}
    </div>
  );
}
