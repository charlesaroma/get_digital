/* After booking: one pass per ticket, the receipt, add to calendar, print, and invite a friend. */
import { CalendarPlus, CircleCheck, Mail, Printer } from "lucide-react";

import ShareBar from "@/components/site/ShareBar";
import Button from "@/components/ui/Button";
import { icsHref } from "@/utils/calendar";
import { absoluteUrl } from "@/utils/format";
import Receipt from "./Receipt";
import TicketPass from "./TicketPass";

export default function IssuedTickets({ issued, event, types, onClose }) {
  const n = issued.tickets.length;
  const nameOf = (id) => types.find((t) => t.id === id)?.name ?? "Ticket";
  const location = `${event.venue}, ${event.address}, ${event.city}`;
  return (
    <div className="gd-print-area flex flex-col gap-6">
      <div role="status" className="flex items-start gap-3">
        <span className="gd-pop grid size-12 shrink-0 place-items-center rounded-full bg-success-soft text-success">
          <CircleCheck aria-hidden="true" size={24} strokeWidth={1.75} />
        </span>
        <div>
          <p className="text-h4">{n === 1 ? "Your ticket is ready" : `Your ${n} tickets are ready`}</p>
          <p className="mt-1 flex items-start gap-2 text-muted">
            <Mail aria-hidden="true" size={18} strokeWidth={1.75} className="mt-1 shrink-0" />
            {issued.email ? `We also sent ${n === 1 ? "it" : "them"} to ${issued.email}.` : "They're also emailed to you."}
          </p>
        </div>
      </div>

      <ul className="flex flex-col gap-4">
        {issued.tickets.map((t, i) => (
          <TicketPass key={t.code} ticket={t} event={event} typeName={nameOf(t.ticketTypeId)} holder={issued.buyerName} number={i + 1} total={n} index={i} />
        ))}
      </ul>
      <p className="text-small text-muted">Show the QR code at the door, on your phone or printed. Each code lets one person in once.</p>

      <Receipt issued={issued} event={event} types={types} />

      <div className="flex flex-col gap-2 sm:flex-row print:hidden">
        <Button href={icsHref({ title: event.title, description: event.summary, location, startsAt: event.startsAt, endsAt: event.endsAt, url: absoluteUrl(`/tickets/${event.slug}`) })} download={`${event.slug}.ics`} variant="outline" icon={CalendarPlus}>
          Add to calendar
        </Button>
        <Button variant="outline" icon={Printer} onClick={() => window.print()}>
          Print or save PDF
        </Button>
        <Button onClick={onClose} className="sm:ml-auto">
          Done
        </Button>
      </div>
      <div className="print:hidden">
        <ShareBar path={`/tickets/${event.slug}`} title={event.title} text={`I'm going to ${event.title}. Join me:`} label="Invite a friend" />
      </div>
    </div>
  );
}
