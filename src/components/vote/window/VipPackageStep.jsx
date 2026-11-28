/* 4. Become a VIP voter: a package (instant votes, votes every day, a Gala ticket), who gets the
   votes (the voter's own pick, never assumed), the price, then PesaPal. */
import { Check, Crown, Lock, Search, Sparkles } from "lucide-react";
import { useState } from "react";

import BeforeYouPay from "@/components/payments/BeforeYouPay";
import PayTrust from "@/components/payments/PayTrust";
import PriceBreakdown from "@/components/payments/PriceBreakdown";
import Button from "@/components/ui/Button";
import NomineeAvatar from "@/components/vote/NomineeAvatar";
import { useCharges } from "@/store/tanstackStore/queries/site";
import { FEE_NOTE, ugx } from "@/utils/charges";
import { cn } from "@/utils/cn";
import { ErrorLine, MiniHeader, StepLabel } from "./parts";
import { STEP_BODY } from "./stepLayout";

function PackagePicker({ packages, chosenId, onChoose, disabled }) {
  return (
    <fieldset className="flex flex-col gap-3" disabled={disabled}>
      <legend className="sr-only">Choose a VIP package</legend>
      {packages.map((p) => {
        const on = p.id === chosenId;
        return (
          <label
            key={p.id}
            className={cn(
              "relative flex cursor-pointer flex-col gap-3 overflow-hidden rounded-2xl p-4 ring-inset transition-[box-shadow,background-color] has-[:focus-visible]:ring-4 has-[:focus-visible]:ring-gd-yellow-500/40",
              on ? "bg-gd-navy-950 text-white ring-2 ring-gd-yellow-500" : "bg-surface ring-1 ring-border hover:ring-border-strong",
            )}
          >
            <input type="radio" name="vip-package" value={p.id} checked={on} onChange={() => onChoose(p.id)} className="sr-only" />
            {on && <span aria-hidden="true" className="gd-grid-bg absolute inset-0 opacity-60" />}
            <span className="relative flex items-start justify-between gap-3">
              <span>
                <span className="flex items-center gap-2 font-bold">
                  <Crown aria-hidden="true" size={16} strokeWidth={2} className="text-gd-yellow-500" />
                  {p.name}
                  {p.label && <span className="rounded-md bg-primary px-1.5 py-0.5 font-mono text-[0.625rem] font-bold uppercase tracking-wider text-gd-navy-900">{p.label}</span>}
                </span>
                <span className={cn("mt-1 block font-mono text-h4 font-bold tabular-nums", on ? "text-gd-yellow-400" : "text-foreground")}>{ugx(p.price)}</span>
              </span>
              <span className={cn("grid size-6 shrink-0 place-items-center rounded-full ring-1", on ? "bg-primary text-gd-navy-900 ring-gd-yellow-500" : "ring-border-strong")}>
                {on && <Check aria-hidden="true" size={14} strokeWidth={3} />}
              </span>
            </span>
            <ul className={cn("relative flex flex-col gap-1.5 text-small", on ? "text-gd-navy-200" : "text-muted")}>
              {p.perks.map((perk) => (
                <li key={perk} className="flex items-start gap-2">
                  <Sparkles aria-hidden="true" size={14} strokeWidth={1.75} className="mt-0.5 shrink-0 text-gd-yellow-500" />
                  {perk}
                </li>
              ))}
            </ul>
          </label>
        );
      })}
      <p className="text-small text-muted">{FEE_NOTE[0].toUpperCase() + FEE_NOTE.slice(1)} · One payment for the whole campaign</p>
    </fieldset>
  );
}

function NomineePicker({ nominees, categories, chosen, dailyVotes, disabled, onChoose }) {
  const [open, setOpen] = useState(!chosen);
  const [query, setQuery] = useState("");
  const q = query.trim().toLowerCase();
  const shown = q ? nominees.filter((n) => n.name.toLowerCase().includes(q)) : nominees;
  const catName = (id) => categories.find((c) => c.id === id)?.name ?? "";

  if (chosen && !open) {
    return (
      <div className="flex items-center gap-3 rounded-2xl bg-surface-muted p-3 ring-1 ring-inset ring-border">
        <NomineeAvatar nominee={chosen} size="sm" />
        <p className="min-w-0 flex-1 text-small text-muted">
          Your {dailyVotes} votes a day go to <strong className="block truncate text-foreground">{chosen.name}</strong>
        </p>
        <button type="button" disabled={disabled} onClick={() => setOpen(true)} className="min-h-11 shrink-0 px-2 text-small font-bold text-foreground underline underline-offset-2 hover:text-link disabled:opacity-40">
          Change
        </button>
      </div>
    );
  }

  return (
    <fieldset className="flex flex-col gap-3" disabled={disabled}>
      <legend className="sr-only">Who gets your votes?</legend>
      {nominees.length > 8 && (
        <label className="flex items-center gap-2 rounded-xl bg-surface px-3 ring-1 ring-inset ring-border-strong focus-within:ring-2 focus-within:ring-gd-yellow-500">
          <Search aria-hidden="true" size={16} className="shrink-0 text-muted" />
          <span className="sr-only">Find a nominee</span>
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search nominees" className="h-11 w-full bg-transparent text-small text-foreground placeholder:text-subtle focus:outline-none" />
        </label>
      )}
      <div className="grid max-h-64 grid-cols-1 gap-2 overflow-y-auto pr-1 sm:grid-cols-2">
        {shown.map((n) => {
          const picked = n.id === chosen?.id;
          return (
            <button
              key={n.id}
              type="button"
              aria-pressed={picked}
              onClick={() => {
                onChoose(n.id);
                setOpen(false);
              }}
              className={cn("flex items-center gap-3 rounded-xl p-2 text-left ring-1 ring-inset transition-colors", picked ? "bg-primary-soft ring-gd-yellow-500" : "bg-surface ring-border hover:ring-border-strong")}
            >
              <NomineeAvatar nominee={n} size="sm" />
              <span className="min-w-0">
                <span className="block truncate text-small font-semibold text-foreground">{n.name}</span>
                <span className="block truncate text-label text-muted">{catName(n.categoryId)}</span>
              </span>
            </button>
          );
        })}
        {!shown.length && <p className="text-small text-muted">No nominee matches “{query}”.</p>}
      </div>
    </fieldset>
  );
}

export default function VipPackageStep({ titleId, poll, nominee, nominees, upgrading, error, onChoose, onUpgrade, onBack }) {
  const packages = poll.vip?.packages ?? [];
  const [packageId, setPackageId] = useState(packages.find((p) => p.label)?.id ?? packages[0]?.id);
  const pack = packages.find((p) => p.id === packageId);
  const charges = useCharges(pack?.price ?? 0);

  return (
    <>
      <MiniHeader titleId={titleId} nominee={nominee} vip title="Become a VIP voter" subtitle={nominee ? `for ${nominee.name}` : poll.title} onBack={onBack} backDisabled={upgrading} />
      <div className={STEP_BODY}>
        <div className="grid gap-6 p-6 lg:grid-cols-2">
          <div className="min-w-0">
            <StepLabel n={1} as="p">
              Choose a package
            </StepLabel>
            <PackagePicker packages={packages} chosenId={packageId} onChoose={setPackageId} disabled={upgrading} />
          </div>

          <div className="flex min-w-0 flex-col gap-5">
            <div>
              <StepLabel n={2} as="p">
                Who gets your votes?
              </StepLabel>
              <NomineePicker nominees={nominees} categories={poll.categories} chosen={nominee} dailyVotes={pack?.dailyVotes ?? 0} disabled={upgrading} onChoose={onChoose} />
            </div>
            <div>
              <StepLabel n={3} as="p">
                Check and pay
              </StepLabel>
              {pack && <PriceBreakdown label={pack.name} charges={charges} />}
            </div>
            {nominee && pack && <BeforeYouPay totalUGX={charges.totalUGX} />}
            <ErrorLine error={error} />
            <p className="text-center text-small text-muted">The package is final and non-refundable once payment is confirmed.</p>
            <Button size="lg" icon={Lock} loading={upgrading} disabled={!nominee || !pack} onClick={() => onUpgrade(pack, charges.totalUGX)} className="w-full">
              {upgrading ? "Opening PesaPal…" : nominee ? `Pay ${ugx(charges.totalUGX)} with PesaPal` : "Choose a nominee to continue"}
            </Button>
            <PayTrust />
          </div>
        </div>
      </div>
    </>
  );
}
