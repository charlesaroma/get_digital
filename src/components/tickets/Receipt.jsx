/* What was bought and what was paid, kept with the tickets so a buyer can print or show it. */
import { ugx, FEE_LABEL } from "@/utils/charges";
import { formatDay, formatTime } from "@/utils/format";

function Row({ label, children, strong }) {
  return (
    <div className={`flex items-baseline justify-between gap-4 py-2 ${strong ? "text-foreground" : "text-muted"}`}>
      <dt className="text-small">{label}</dt>
      <dd className={`text-right font-mono tabular-nums ${strong ? "text-h4 font-bold" : "text-small"}`}>{children}</dd>
    </div>
  );
}

export default function Receipt({ issued, event, types }) {
  const lines = Object.values(
    issued.tickets.reduce((m, t) => {
      const type = types.find((x) => x.id === t.ticketTypeId);
      m[t.ticketTypeId] ??= { name: type?.name ?? "Ticket", qty: 0, price: type?.price ?? 0 };
      m[t.ticketTypeId].qty += 1;
      return m;
    }, {}),
  );
  const paidAt = issued.paidAt ?? new Date().toISOString();
  return (
    <section aria-labelledby="receipt-title" className="rounded-2xl bg-surface-muted p-5 ring-1 ring-inset ring-border print:break-inside-avoid">
      <div className="mb-2 flex flex-wrap items-baseline justify-between gap-2">
        <h3 id="receipt-title" className="eyebrow text-muted">
          Receipt
        </h3>
        <p className="font-mono text-small text-muted">{issued.reference}</p>
      </div>
      <dl className="divide-y divide-border">
        <Row label="Event">{event.title}</Row>
        {issued.buyerName && <Row label="Booked by">{issued.buyerName}</Row>}
        <Row label="Date">
          {formatDay(paidAt)}, {formatTime(paidAt)}
        </Row>
        {lines.map((l) => (
          <Row key={l.name} label={`${l.qty} × ${l.name}`}>
            {l.price === 0 ? "Free" : ugx(l.qty * l.price)}
          </Row>
        ))}
        {issued.chargesUGX > 0 && <Row label={FEE_LABEL}>{ugx(issued.chargesUGX)}</Row>}
        <Row label="Total paid" strong>
          {issued.amountUGX ? ugx(issued.amountUGX) : "Free"}
        </Row>
      </dl>
    </section>
  );
}
