/* Member (voter) sign-in: Google or Apple, for the free daily vote and VIP passes.
   Dummy mode shows our own two buttons and signs in a demo voter. Live, Google's own button
   (it has to be theirs) and Apple's popup hand an ID token to the API. */
import { useQueryClient } from "@tanstack/react-query";
import { createContext, use, useCallback, useMemo, useState } from "react";

import { useMockApi } from "@/store/tanstackStore/services/api";
import { preloadApple, renderGoogleButton, voterProviders } from "@/store/tanstackStore/services/auth/identityProviders";
import { signInVoterWith, signOutVoter } from "@/store/tanstackStore/services/auth/memberAuthApi";
import { currentMember } from "@/store/tanstackStore/services/auth/memberSession";

/** How the vote window signs voters in. */
const voterSignIn = useMockApi
  ? { live: false, providers: { google: true, apple: true } }
  : { live: true, providers: voterProviders, renderGoogleButton, preloadApple };

const MemberAuthContext = createContext(null);

export function MemberAuthProvider({ children }) {
  const qc = useQueryClient();
  const [member, setMember] = useState(currentMember);

  const signInVoter = useCallback(async (provider, idToken) => {
    const voter = await signInVoterWith(provider, idToken);
    setMember(voter);
    return voter;
  }, []);

  const signOut = useCallback(() => {
    signOutVoter();
    setMember(null);
    qc.removeQueries({ queryKey: ["member"] });
  }, [qc]);

  const value = useMemo(() => ({ member, signInVoter, signOut, voterSignIn }), [member, signInVoter, signOut]);
  return <MemberAuthContext value={value}>{children}</MemberAuthContext>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useMemberAuth() {
  const ctx = use(MemberAuthContext);
  if (!ctx) throw new Error("useMemberAuth must be used inside MemberAuthProvider");
  return ctx;
}
