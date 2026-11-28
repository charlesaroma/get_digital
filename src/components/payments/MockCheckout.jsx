/* Dummy mode's pretend PesaPal: a terminal-style readout that walks through what really happens
   (prompt sent, PIN, confirmation) while the order settles by itself. Never shown live. */
import { CircleCheck, CircleX } from "lucide-react";
import { useEffect, useState } from "react";

import { ugx } from "@/utils/charges";

const LINES = ["Connecting to PesaPal sandbox", "Payment prompt sent to 07•• ••• 123", "Waiting for the PIN on your phone", "Confirming with the network"];

export default function MockCheckout({ checkout, status }) {
  const [shown, setShown] = useState(1);
  useEffect(() => {
    const t = setInterval(() => setShown((n) => Math.min(LINES.length, n + 1)), 900);
    return () => clearInterval(t);
  }, []);
  const done = status === "completed";
  const failed = status === "failed" || status === "reversed";

  return (
    <div className="flex h-full min-h-[420px] flex-col items-center justify-center gap-6 bg-gd-navy-950 p-6 text-gd-navy-100">
      <div className="w-full max-w-sm overflow-hidden rounded-xl ring-1 ring-gd-navy-700">
        <div className="flex items-center gap-1.5 border-b border-gd-navy-700 bg-gd-navy-900 px-3 py-2">
          <span className="size-2.5 rounded-full bg-gd-navy-600" />
          <span className="size-2.5 rounded-full bg-gd-navy-600" />
          <span className="size-2.5 rounded-full bg-gd-yellow-500" />
          <span className="ml-2 font-mono text-[0.6875rem] text-gd-navy-400">pesapal://sandbox/checkout</span>
        </div>
        <div className="flex flex-col gap-2 p-4 font-mono text-small">
          <p className="text-gd-yellow-400">$ pay {ugx(checkout.amountUGX)}</p>
          {LINES.slice(0, shown).map((line, i) => (
            <p key={line} className="gd-type-in flex gap-2 text-gd-navy-200">
              <span className="text-gd-navy-500">{String(i + 1).padStart(2, "0")}</span>
              {line}
              {i === shown - 1 && !done && !failed && <span className="gd-caret" aria-hidden="true" />}
            </p>
          ))}
          {done && (
            <p className="gd-type-in flex items-center gap-2 font-semibold text-gd-success-400">
              <CircleCheck aria-hidden="true" size={16} /> Approved
            </p>
          )}
          {failed && (
            <p className="gd-type-in flex items-center gap-2 font-semibold text-gd-error-400">
              <CircleX aria-hidden="true" size={16} /> Declined
            </p>
          )}
        </div>
        {!done && !failed && <div className="gd-scanbar h-0.5" aria-hidden="true" />}
      </div>
      <p role="status" className="max-w-xs text-center text-small text-gd-navy-400">
        Demo payment. Nothing is charged. It approves by itself in a few seconds.
      </p>
    </div>
  );
}
