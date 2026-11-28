/* Small pieces the vote window's steps share. */
import { ArrowLeft, Crown } from "lucide-react";
import { useState } from "react";

import NomineeAvatar from "@/components/vote/NomineeAvatar";
import { cn } from "@/utils/cn";
import { formatShortDay, formatTime, initialsOf } from "@/utils/format";

/** "Sat 9 Jan 00:00", in Kampala time. */
export const nextVoteLabel = (date) => `${formatShortDay(date.toISOString())} ${formatTime(date.toISOString())}`;

/** The inner steps (buy, VIP, sign in): a header pinned at the top, the body scrolling under it. */
export const STEP_HEADER = "flex shrink-0 items-center gap-3 border-b border-border p-4 pr-16 sm:p-5 sm:pr-16";
export const STEP_BODY = "min-h-0 flex-1 overflow-y-auto overscroll-contain pb-[env(safe-area-inset-bottom)] [scrollbar-width:thin]";

export function ErrorLine({ error }) {
  if (!error) return null;
  return (
    <p role="alert" className="rounded-xl bg-error-soft px-4 py-3 text-small font-semibold text-error">
      {error}
    </p>
  );
}

/** Mono label for a section inside a step, e.g. "01 How many votes?" */
export function StepLabel({ n, children, htmlFor, as: As = htmlFor ? "label" : "p" }) {
  return (
    <As htmlFor={htmlFor} className="mb-3 flex items-center gap-2 text-small font-semibold text-foreground">
      {n && <span className="font-mono text-label text-gd-yellow-700 dark:text-gd-yellow-400">{String(n).padStart(2, "0")}</span>}
      {children}
    </As>
  );
}

export function MiniHeader({ titleId, nominee, title, subtitle, onBack, backDisabled, vip }) {
  return (
    <div className={STEP_HEADER}>
      {onBack && (
        <button
          type="button"
          onClick={onBack}
          disabled={backDisabled}
          aria-label="Back"
          className="grid size-11 shrink-0 place-items-center rounded-full text-muted transition-colors hover:bg-surface-muted hover:text-foreground disabled:opacity-40"
        >
          <ArrowLeft aria-hidden="true" size={20} strokeWidth={1.75} />
        </button>
      )}
      {nominee ? (
        <NomineeAvatar nominee={nominee} size="sm" />
      ) : (
        <span className="gd-hex grid size-11 shrink-0 place-items-center bg-gd-navy-900 text-gd-yellow-400">
          <Crown aria-hidden="true" size={20} strokeWidth={1.75} />
        </span>
      )}
      <div className="min-w-0">
        <h2 id={titleId} className="flex items-center gap-1.5 truncate font-sans text-body font-bold text-foreground">
          {vip && <Crown aria-hidden="true" size={16} strokeWidth={2} className="shrink-0 text-gd-yellow-600" />}
          {title}
        </h2>
        <p className="truncate text-small text-muted">{subtitle ?? (nominee ? `for ${nominee.name}` : "")}</p>
      </div>
    </div>
  );
}

/**
 * The whole portrait, never cropped: the sharp photo centred over a blurred copy of itself on a
 * circuit grid, so any shape of photo fills the header cleanly. No photo: initials on a hexagon.
 */
export function PhotoHeader({ nominee }) {
  const [failed, setFailed] = useState(false);
  const photo = nominee.image && !failed;
  return (
    <div className="gd-grid-bg relative h-64 shrink-0 overflow-hidden bg-gd-navy-950 sm:h-72">
      {photo && <img src={nominee.image} alt="" aria-hidden="true" className="absolute inset-0 size-full scale-125 object-cover opacity-40 blur-2xl" />}
      <div className="absolute inset-0 bg-gradient-to-t from-surface via-transparent to-transparent" />
      <div className="relative flex h-full items-center justify-center px-6 pt-6 pb-4">
        {photo ? (
          <img src={nominee.image} alt={nominee.name} onError={() => setFailed(true)} className="max-h-full max-w-full rounded-2xl object-contain shadow-lift ring-1 ring-white/15" />
        ) : (
          <span aria-hidden="true" className="gd-hex grid h-36 w-40 place-items-center bg-primary font-display text-h1 font-semibold text-gd-navy-900">
            {initialsOf(nominee.name)}
          </span>
        )}
      </div>
    </div>
  );
}

/** Quantity stepper: − [ number ] +, typed or tapped. */
export function Stepper({ id, value, onChange, min = 1, max, disabled, invalid, describedBy, label }) {
  const n = Number(value);
  const valid = Number.isInteger(n) && n >= min && n <= max;
  const step = (by) => onChange(String(Math.min(max, Math.max(min, (valid ? n : 0) + by))));
  const btn =
    "grid w-14 shrink-0 place-items-center rounded-2xl bg-surface-muted text-foreground ring-1 ring-inset ring-border transition-colors hover:ring-border-strong disabled:opacity-40";
  return (
    <div className="flex items-stretch gap-3">
      <button type="button" onClick={() => step(-1)} disabled={disabled || !valid || n <= min} aria-label={`One ${label} fewer`} className={btn}>
        <span aria-hidden="true" className="font-mono text-h3">−</span>
      </button>
      <input
        id={id}
        type="text"
        inputMode="numeric"
        autoComplete="off"
        value={value}
        onChange={(e) => onChange(e.target.value.replace(/\D/g, "").slice(0, String(max).length))}
        disabled={disabled}
        aria-invalid={invalid || undefined}
        aria-describedby={describedBy}
        className={cn(
          "h-16 min-w-0 flex-1 rounded-2xl bg-surface text-center font-mono text-h2 font-bold tabular-nums text-foreground ring-1 ring-inset ring-border-strong outline-none transition-shadow",
          "focus:ring-2 focus:ring-gd-yellow-500 aria-invalid:ring-2 aria-invalid:ring-error",
        )}
      />
      <button type="button" onClick={() => step(1)} disabled={disabled || n >= max} aria-label={`One ${label} more`} className={btn}>
        <span aria-hidden="true" className="font-mono text-h3">+</span>
      </button>
    </div>
  );
}
