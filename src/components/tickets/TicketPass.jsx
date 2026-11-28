/* One ticket, built to be shown at the door: the event on the left, a perforated stub with the QR
   code on the right (below on a phone). The QR holds only the code; the door scanner looks it up. */
import { Download } from "lucide-react";
import QRCode from "qrcode";
import { useEffect, useState } from "react";

import { formatDay, formatTimeRange } from "@/utils/format";

function Fact({ label, children }) {
  return (
    <div className="flex min-w-0 flex-col gap-0.5">
      <dt className="font-mono text-[0.625rem] font-bold uppercase tracking-[0.18em] text-gd-navy-400">{label}</dt>
      <dd className="text-small font-semibold break-words text-white">{children}</dd>
    </div>
  );
}

export default function TicketPass({ ticket, event, typeName, holder, number, total, index = 0 }) {
  const [qr, setQr] = useState("");
  useEffect(() => {
    let alive = true;
    QRCode.toDataURL(ticket.code, { width: 360, margin: 1, errorCorrectionLevel: "M", color: { dark: "#171828", light: "#ffffff" } }).then((url) => alive && setQr(url));
    return () => {
      alive = false;
    };
  }, [ticket.code]);

  return (
    <li style={{ "--i": index }} className="gd-rise-in ticket-pass relative flex break-inside-avoid flex-col overflow-hidden rounded-3xl bg-gd-navy-950 text-white ring-1 ring-gd-navy-700 md:flex-row print:ring-gd-navy-300">
      <span aria-hidden="true" className="absolute inset-x-0 top-0 h-1 bg-primary" />
      <span aria-hidden="true" className="gd-grid-bg pointer-events-none absolute inset-0 opacity-50" />

      <div className="relative flex min-w-0 flex-1 flex-col gap-5 p-6 pt-7">
        <div className="flex items-center justify-between gap-3">
          <span className="font-display text-small font-semibold tracking-tight">
            GetDigital<span className="text-gd-yellow-400">256</span>
          </span>
          <span className="rounded-md bg-primary px-2.5 py-1 font-mono text-[0.6875rem] font-bold uppercase tracking-widest text-gd-navy-900">{typeName}</span>
        </div>
        <div>
          <p className="font-display text-h4 leading-tight">{event.title}</p>
          <p className="mt-1 text-small text-gd-navy-300">Organised by {event.organiser}</p>
        </div>
        <dl className="grid grid-cols-2 gap-x-4 gap-y-4 border-t border-gd-navy-700 pt-5">
          <Fact label="Date">{formatDay(event.startsAt)}</Fact>
          <Fact label="Time">{formatTimeRange(event.startsAt, event.endsAt)}</Fact>
          <Fact label="Venue">
            {event.venue}, {event.city}
          </Fact>
          {holder && <Fact label="Holder">{holder}</Fact>}
          {total > 1 && (
            <Fact label="Ticket">
              {number} of {total}
            </Fact>
          )}
        </dl>
      </div>

      {/* The tear line, with a notch cut out of each end. */}
      <div className="relative flex shrink-0 flex-col items-center gap-3 border-t-2 border-dashed border-gd-navy-600 p-6 md:w-60 md:border-t-0 md:border-l-2">
        <span aria-hidden="true" className="absolute -top-3 -left-3 size-6 rounded-full bg-surface md:-top-3 md:-left-3" />
        <span aria-hidden="true" className="absolute -top-3 -right-3 size-6 rounded-full bg-surface md:top-auto md:right-auto md:-bottom-3 md:-left-3" />
        {qr ? <img src={qr} alt={`QR code for ticket ${ticket.code}`} width={168} height={168} className="rounded-2xl bg-white p-2" /> : <div aria-hidden="true" className="size-[168px] animate-pulse rounded-2xl bg-white/10" />}
        <p className="font-mono text-body font-bold tracking-[0.15em] text-gd-yellow-400">{ticket.code}</p>
        <p className="text-center font-mono text-[0.6875rem] font-bold uppercase tracking-widest text-gd-navy-400">Scan at the door · One entry</p>
        {qr && (
          <a href={qr} download={`${ticket.code}.png`} className="inline-flex min-h-11 items-center gap-2 font-mono text-[0.6875rem] font-bold uppercase tracking-widest text-gd-navy-200 hover:text-gd-yellow-400 print:hidden">
            <Download aria-hidden="true" size={15} /> Save QR
          </a>
        )}
      </div>
    </li>
  );
}
