/* 2. Sign in with Google or Apple: for the free vote (one per person a day), for a VIP pass (it's
   kept with the account), or to see a VIP pass already bought. */
import { LoaderCircle, ShieldCheck } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";

import { AppleLogo, GoogleLogo } from "@/components/ui/ProviderLogos";
import { cn } from "@/utils/cn";
import { ErrorLine, MiniHeader } from "./parts";

const PROVIDERS = [
  { id: "google", label: "Continue with Google", Logo: GoogleLogo, className: "bg-surface text-foreground ring-1 ring-inset ring-border-strong hover:bg-surface-muted" },
  { id: "apple", label: "Continue with Apple", Logo: AppleLogo, className: "bg-gd-navy-950 text-white hover:bg-gd-navy-800 dark:bg-white dark:text-gd-navy-950 dark:hover:bg-gd-navy-100" },
];
const btn = "inline-flex min-h-14 w-full items-center justify-center gap-3 rounded-full px-6 font-semibold transition-colors disabled:cursor-wait disabled:opacity-60";

const TITLE = { vote: "Sign in to vote free", vip: "Sign in to become a VIP voter", status: "Sign in to see your VIP pass" };
const WHY = {
  vote: "Signing in makes sure everyone gets one free vote a day in each category.",
  vip: "Your VIP pass and Gala ticket are kept with your account, and your daily votes are given for you every day. Then it's on to PesaPal to pay.",
  status: "Sign in with the same Google or Apple account you paid with, and your VIP pass, daily votes and ticket code show here.",
};

/**
 * Live, the press has to land on Google's own button (drawn by its script), which hands over the
 * ID token. It sits invisibly over ours, so the window keeps its own look while Google takes the press.
 */
function GoogleButton({ render, onCredential, busy, disabled, busyLabel }) {
  const ref = useRef(null);
  const [failed, setFailed] = useState("");
  const handler = useRef(onCredential);
  useEffect(() => {
    handler.current = onCredential;
  });

  useEffect(() => {
    let cleanup;
    let alive = true;
    render(ref.current, (idToken) => handler.current(idToken))
      .then((off) => (alive ? (cleanup = off) : off()))
      .catch((err) => alive && setFailed(err.message));
    return () => {
      alive = false;
      cleanup?.();
    };
  }, [render]);

  if (failed) return <ErrorLine error={failed} />;
  return (
    <div className="group relative rounded-full focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-ring">
      <span aria-hidden="true" className={cn(btn, PROVIDERS[0].className, disabled && "opacity-60")}>
        {busy ? <LoaderCircle size={20} className="animate-spin" /> : <GoogleLogo className="size-5" />}
        {busy ? busyLabel : PROVIDERS[0].label}
      </span>
      {busy && (
        <span role="status" className="sr-only">
          {busyLabel}
        </span>
      )}
      <div ref={ref} className={cn("absolute inset-0 flex items-center justify-center overflow-hidden rounded-full opacity-[0.01] [&>div]:scale-y-125", disabled && "pointer-events-none")} />
    </div>
  );
}

export default function SignInStep({ titleId, nominee, purpose = "vote", voterSignIn, signingIn, voting, error, onSignIn, onBack }) {
  const busy = Boolean(signingIn) || voting;
  const busyLabel = voting ? "Counting your vote…" : "Signing in…";
  const { live, providers, preloadApple, renderGoogleButton } = voterSignIn;
  const shown = PROVIDERS.filter((p) => providers[p.id]);

  // Apple's popup must open straight from the tap, so its script loads as the step opens.
  useEffect(() => {
    if (live && providers.apple) preloadApple?.().catch(() => {});
  }, [live, providers.apple, preloadApple]);

  return (
    <>
      <MiniHeader titleId={titleId} nominee={nominee} title={TITLE[purpose] ?? TITLE.vote} onBack={busy ? undefined : onBack} />
      <div className="flex flex-col gap-5 p-6">
        <p className="leading-relaxed text-muted">
          {WHY[purpose] ?? WHY.vote} We only see your name and email, never your password.
        </p>

        <ErrorLine error={error} />
        {!shown.length && <ErrorLine error="Signing in to vote isn't available yet. You can still boost with paid votes." />}

        <div className="flex flex-col gap-3">
          {live && providers.google && <GoogleButton render={renderGoogleButton} onCredential={(idToken) => onSignIn("google", idToken)} busy={busy && signingIn === "google"} disabled={busy} busyLabel={busyLabel} />}
          {shown
            .filter(({ id }) => !live || id !== "google")
            .map(({ id, label, Logo, className }) => (
              <button key={id} type="button" onClick={() => onSignIn(id)} disabled={busy} className={cn(btn, className)}>
                {signingIn === id ? <LoaderCircle aria-hidden="true" size={20} className="animate-spin" /> : <Logo className="size-5" />}
                {signingIn === id ? busyLabel : label}
              </button>
            ))}
        </div>

        {!live && <p className="rounded-xl bg-surface-muted px-3 py-2 text-center font-mono text-small text-muted">Demo mode: signs in a demo voter.</p>}

        <p className="flex items-start gap-2 text-small leading-relaxed text-muted">
          <ShieldCheck aria-hidden="true" size={16} strokeWidth={1.75} className="mt-0.5 shrink-0 text-success" />
          <span>
            By continuing you agree to the{" "}
            <Link to="/voting-rules" target="_blank" className="font-semibold text-foreground underline underline-offset-2 hover:text-link">
              Voting Rules
            </Link>{" "}
            and{" "}
            <Link to="/privacy" target="_blank" className="font-semibold text-foreground underline underline-offset-2 hover:text-link">
              Privacy Policy
            </Link>
            .
          </span>
        </p>
      </div>
    </>
  );
}
