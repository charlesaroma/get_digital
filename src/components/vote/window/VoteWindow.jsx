/* Vote Window
 * One window for the whole vote, in steps:
 *   choose → (sign in) → done                    the free daily vote
 *   choose → buy → pay → done                    votes bought through PesaPal
 *   choose → vip → (sign in) → pay → done        VIP pass (votes now, votes every day, a Gala ticket)
 *   pay → failed → (try again) buy | vip         PesaPal turned it down: why, then a new payment
 * "pay" is PesaPal's own page, inside this window. Opened from the campaign page's VIP button
 * there's no nominee yet: the VIP step asks who gets the votes.
 * Render it inside <AnimatePresence> so it animates out. */
import { useQueryClient } from "@tanstack/react-query";
import { X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useCallback, useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";

import { EASE } from "@/components/motion/ease";
import PaymentFailedStep from "@/components/payments/PaymentFailedStep";
import PesapalStep from "@/components/payments/PesapalStep";
import { useMemberAuth } from "@/store/context/MemberAuthContext";
import { myVoteQuery, useCreateOrder, useMyVote, useVoting } from "@/store/tanstackStore/queries/site";
import { cn } from "@/utils/cn";
import { formatCount } from "@/utils/format";
import BuyVotesStep from "./BuyVotesStep";
import ChooseStep from "./ChooseStep";
import DoneStep from "./DoneStep";
import SignInStep from "./SignInStep";
import VipPackageStep from "./VipPackageStep";

const PROGRESS = { choose: 0.2, signin: 0.4, buy: 0.45, vip: 0.45, pay: 0.75, failed: 1, done: 1 };

export default function VoteWindow({ poll, nominees, nomineeId, showCounts, onClose, initialStep = "choose", initialSignInFor = "vote" }) {
  const queryClient = useQueryClient();
  const { member, signInVoter, signOut, voterSignIn } = useMemberAuth();
  const { castFreeVote, setVipNominee, voting, switchingVip } = useVoting();
  const order = useCreateOrder();
  const [step, setStep] = useState(initialStep);
  const [done, setDone] = useState(null); // { kind: "free" | "bought" | "vip", votes, ticketCode, dailyVotes, reference }
  const [error, setError] = useState("");
  const [failure, setFailure] = useState(null); // { reference, kind, reason }
  const [signingIn, setSigningIn] = useState(null);
  const [signInFor, setSignInFor] = useState(initialSignInFor); // "vote" | "vip" | "status"
  const [chosenId, setChosenId] = useState(nomineeId ?? null);
  const [checkout, setCheckout] = useState(null); // { reference, redirectUrl, kind, amountUGX, label }
  const [paying, setPaying] = useState(null); // "votes" | "vip" while the order is being created
  const pendingVip = useRef(null); // the package chosen before signing in
  const nominee = nominees.find((n) => n.id === chosenId) ?? null;
  const category = poll.categories.find((c) => c.id === nominee?.categoryId);
  const titleId = useId();
  const panelRef = useRef(null);

  // One vote or payment request at a time: blocks a second click in the same instant.
  const busyRef = useRef(false);
  const once =
    (action) =>
    async (...args) => {
      if (busyRef.current) return;
      busyRef.current = true;
      try {
        return await action(...args);
      } finally {
        busyRef.current = false;
      }
    };

  // The latest onClose, so the effects below run once rather than on every render.
  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  });

  // Escape closes; the page behind stops scrolling; focus moves inside.
  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && onCloseRef.current();
    const { overflow } = document.body.style;
    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", onKey);
    panelRef.current?.focus();
    return () => {
      document.body.style.overflow = overflow;
      document.removeEventListener("keydown", onKey);
    };
  }, []);

  // The phone's Back button closes the window rather than leaving the page: the window adds a
  // history entry of its own, and Back takes it away. Closed any other way, it takes it back off.
  useEffect(() => {
    const mark = `vote-window-${Math.random().toString(36).slice(2)}`;
    let pushed = false;
    let wentBack = false;
    const timer = setTimeout(() => {
      window.history.pushState({ ...window.history.state, gdWindow: mark }, "");
      pushed = true;
    }, 0);
    const onPop = () => {
      if (!pushed || window.history.state?.gdWindow === mark) return;
      wentBack = true;
      onCloseRef.current();
    };
    window.addEventListener("popstate", onPop);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("popstate", onPop);
      if (pushed && !wentBack && window.history.state?.gdWindow === mark) window.history.back();
    };
  }, []);

  const { freeVoteOpensAt, vipPass } = useMyVote(member?.id, poll.id, nominee?.categoryId);

  const vote = once(async () => {
    setError("");
    try {
      await castFreeVote({ pollId: poll.id, categoryId: nominee.categoryId, nomineeId: nominee.id });
      setDone({ kind: "free", votes: 1 });
      setStep("done");
    } catch (err) {
      if (err.code === "sign_in" || err.status === 401) {
        setSignInFor("vote");
        setStep("signin");
        return;
      }
      setError(err.message);
      setStep("choose");
    }
  });

  const onFreeVote = () => {
    if (member) return vote();
    setSignInFor("vote");
    setStep("signin");
  };

  const startCheckout = async (input, details) => {
    const res = await order.mutateAsync(input);
    setCheckout({ reference: res.reference, redirectUrl: res.redirectUrl, ...details });
    setStep("pay");
  };

  const onBuy = once(async (votes, totalUGX) => {
    setError("");
    setPaying("votes");
    try {
      await startCheckout({ kind: "votes", pollId: poll.id, nomineeId: nominee.id, votes }, { kind: "votes", amountUGX: totalUGX, label: `${formatCount(votes)} votes for ${nominee.name}` });
    } catch (err) {
      setError(err.message);
    } finally {
      setPaying(null);
    }
  });

  const upgrade = once(async (pack, totalUGX) => {
    setError("");
    setPaying("vip");
    try {
      await startCheckout({ kind: "vip", pollId: poll.id, nomineeId: nominee.id, packageId: pack.id }, { kind: "vip", amountUGX: totalUGX, label: `${pack.name}, ${poll.title}`, dailyVotes: pack.dailyVotes });
    } catch (err) {
      // Already a VIP voter (they just signed in): their pass, not an error.
      if (err.code === "already_vip") {
        await queryClient.invalidateQueries({ queryKey: ["member"] });
        if (nominee) setStep("choose");
        else onClose();
        return;
      }
      if (err.code === "sign_in" || err.status === 401) {
        setSignInFor("vip");
        setStep("signin");
        return;
      }
      setError(err.message);
      setStep("vip");
    } finally {
      setPaying(null);
    }
  });

  // VIP belongs to a voter, so anyone signed out signs in first.
  const onUpgradeVip = (pack, totalUGX) => {
    pendingVip.current = { pack, totalUGX };
    if (member) return upgrade(pack, totalUGX);
    setSignInFor("vip");
    setStep("signin");
  };

  // "Already a VIP voter? Sign in": their pass shows on the campaign page; another account says so here.
  const showPass = async (voter) => {
    const status = await queryClient.fetchQuery({ ...myVoteQuery(voter.id, poll.id), staleTime: 0 });
    if (status.vip) return onClose();
    setError("This account isn't a VIP voter in this campaign. If you paid with another Google or Apple account, sign in with that one.");
  };

  // `idToken` comes from Google's own button when live; Apple and demo mode get it themselves.
  const onSignIn = async (provider, idToken) => {
    setError("");
    setSigningIn(provider);
    try {
      const voter = await signInVoter(provider, idToken);
      if (signInFor === "status") await showPass(voter);
      else if (signInFor === "vip" && pendingVip.current) await upgrade(pendingVip.current.pack, pendingVip.current.totalUGX);
      else await vote();
    } catch (err) {
      setError(err.message);
    } finally {
      setSigningIn(null);
    }
  };

  const switchVip = once(async () => {
    setError("");
    try {
      await setVipNominee({ pollId: poll.id, nomineeId: nominee.id });
    } catch (err) {
      setError(err.message);
    }
  });

  // PesaPal settled the checkout (the server asked it).
  const onPaid = useCallback(
    (paid) => {
      setDone({
        kind: paid.kind === "vip" ? "vip" : "bought",
        votes: paid.votes,
        ticketCode: paid.ticketCode,
        reference: paid.reference,
        dailyVotes: checkout?.dailyVotes,
      });
      setCheckout(null);
      setStep("done");
    },
    [checkout?.dailyVotes],
  );
  const onPayFailed = useCallback((failed) => {
    setCheckout(null);
    setFailure(failed);
    setStep((s) => (s === "pay" ? "failed" : s));
  }, []);
  const retry = () => {
    setStep(failure?.kind === "vip" ? "vip" : "buy");
    setFailure(null);
    setError("");
  };

  const back = () => {
    setError("");
    if (nominee) setStep("choose");
    else onClose();
  };
  const leavePay = () => {
    setStep(checkout?.kind === "vip" ? "vip" : "buy");
    setCheckout(null);
  };

  const isPay = step === "pay";
  const wide = step === "vip" || step === "buy";
  const centred = step === "signin";
  const sheet = step === "done" || step === "failed";

  let body = null;
  if (step === "choose" && nominee) {
    body = (
      <ChooseStep
        titleId={titleId}
        poll={poll}
        nominee={nominee}
        category={category}
        showCounts={showCounts}
        member={member}
        vipPass={vipPass}
        freeVoteOpensAt={freeVoteOpensAt}
        voting={voting}
        switchingVip={switchingVip}
        error={error}
        onFreeVote={onFreeVote}
        onBuy={() => setStep("buy")}
        onVip={() => setStep("vip")}
        onSwitchVip={switchVip}
        onSignOut={signOut}
      />
    );
  } else if (step === "signin") {
    body = <SignInStep titleId={titleId} nominee={nominee} purpose={signInFor} voterSignIn={voterSignIn} signingIn={signingIn} voting={voting || Boolean(paying)} error={error} onSignIn={onSignIn} onBack={back} />;
  } else if (step === "buy" && nominee) {
    body = <BuyVotesStep titleId={titleId} poll={poll} nominee={nominee} buying={paying === "votes"} error={error} onBuy={onBuy} onBack={back} />;
  } else if (step === "vip") {
    body = <VipPackageStep titleId={titleId} poll={poll} nominee={nominee} nominees={nominees} upgrading={paying === "vip"} error={error} onChoose={setChosenId} onUpgrade={onUpgradeVip} onBack={back} />;
  } else if (isPay && checkout) {
    body = <PesapalStep titleId={titleId} checkout={checkout} onCompleted={onPaid} onFailed={onPayFailed} onBack={leavePay} />;
  } else if (step === "failed" && failure) {
    body = <PaymentFailedStep titleId={titleId} failure={failure} onRetry={retry} onClose={onClose} />;
  } else if (step === "done" && nominee && done) {
    body = <DoneStep titleId={titleId} poll={poll} nominee={nominee} done={done} showCounts={showCounts} freeVoteOpensAt={freeVoteOpensAt} canBoost={poll.boost?.enabled} onBuyMore={() => setStep("buy")} onClose={onClose} />;
  }

  return createPortal(
    <div className={cn("fixed inset-0 z-1000 flex justify-center sm:items-center sm:p-4", sheet ? "items-end" : centred ? "items-center p-4" : "items-center")}>
      <motion.button
        type="button"
        aria-label="Close"
        tabIndex={-1}
        onClick={onClose}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.2 }}
        className="absolute inset-0 bg-gd-navy-950/70 backdrop-blur-sm"
      />

      <motion.div
        ref={panelRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        initial={{ opacity: 0, y: 28, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 20, scale: 0.98 }}
        transition={{ duration: 0.32, ease: EASE }}
        className={cn(
          "relative flex w-full flex-col bg-surface text-foreground shadow-lift outline-none",
          isPay
            ? "h-dvh overflow-hidden sm:h-[92dvh] sm:max-w-2xl sm:rounded-[1.75rem] sm:ring-1 sm:ring-border"
            : cn(
                "sm:h-auto sm:max-h-[92dvh] sm:max-w-md sm:rounded-[1.75rem] sm:ring-1 sm:ring-border",
                centred
                  ? "max-h-[92dvh] overflow-y-auto rounded-[1.75rem] ring-1 ring-border"
                  : sheet
                    ? "max-h-[92dvh] overflow-y-auto rounded-t-[1.75rem] pb-[env(safe-area-inset-bottom)]"
                    : cn("h-dvh", wide ? "overflow-hidden lg:max-w-220" : "overflow-y-auto"),
              ),
        )}
      >
        {/* Progress hairline: how far through the vote this is. */}
        <div aria-hidden="true" className="absolute inset-x-0 top-0 z-30 h-0.75 overflow-hidden sm:rounded-t-[1.75rem]">
          <motion.div className="h-full origin-left bg-primary" initial={false} animate={{ scaleX: PROGRESS[step] ?? 0.2 }} transition={{ duration: 0.45, ease: EASE }} />
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="absolute top-3 right-3 z-20 grid size-11 place-items-center rounded-full bg-gd-navy-950/55 text-white backdrop-blur-md transition-colors hover:bg-gd-navy-950/80"
        >
          <X aria-hidden="true" size={20} strokeWidth={1.75} />
        </button>

        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={step}
            initial={{ opacity: 0, x: 14 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -14 }}
            transition={{ duration: 0.18, ease: EASE }}
            className={cn("flex flex-col", (isPay || wide) && "min-h-0 flex-1")}
          >
            {body}
          </motion.div>
        </AnimatePresence>
      </motion.div>
    </div>,
    document.body,
  );
}
