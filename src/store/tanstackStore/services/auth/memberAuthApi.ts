/* Member Auth: voters sign in with Google or Apple to cast their free daily vote.
   Live: `POST auth/google | auth/apple { idToken, name? }` → { member, accessToken }.
   Dummy mode: a demo voter, no provider scripts. */
import { http, mockApi, useMockApi } from "../api";
import type { MemberSession } from "../types";
import { appleSignIn } from "./identityProviders";
import { clearSession, saveSession } from "./memberSession";

export type Provider = "google" | "apple";

const demo = (provider: Provider): MemberSession => ({
  member: { id: `m_demo_${provider}`, name: "Demo Voter", email: provider === "apple" ? "demo.voter@icloud.com" : "demo.voter@gmail.com", provider },
  accessToken: `demo-${provider}`,
});

/** Google gives `idToken` from its own button; Apple's popup opens here. */
export async function signInVoterWith(provider: Provider, idToken?: string) {
  let session: MemberSession;
  if (useMockApi) {
    session = await mockApi(() => demo(provider), 600);
  } else {
    let body: { idToken: string; name?: string };
    if (provider === "apple") body = await appleSignIn();
    else if (idToken) body = { idToken };
    else throw new Error("Google sign-in didn't finish. Please try again.");
    session = await http.post<MemberSession>(`auth/${provider}`, body);
  }
  saveSession(session);
  return session.member;
}

export function signOutVoter() {
  clearSession();
}
