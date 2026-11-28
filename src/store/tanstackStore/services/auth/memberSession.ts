/* Member Session: the signed-in voter and their API token, kept in this browser. */
import type { Member, MemberSession } from "../types";

const KEY = "gd-member";

export function readSession(): MemberSession | null {
  try {
    const raw = localStorage.getItem(KEY);
    const s = raw ? (JSON.parse(raw) as MemberSession) : null;
    return s?.member && s.accessToken ? s : null;
  } catch {
    return null;
  }
}

export function saveSession(session: MemberSession) {
  try {
    localStorage.setItem(KEY, JSON.stringify(session));
  } catch {
    /* private mode: signed in for this page only */
  }
}

export function clearSession() {
  try {
    localStorage.removeItem(KEY);
  } catch {
    /* nothing kept */
  }
}

export const memberToken = () => readSession()?.accessToken ?? "";
export const currentMember = (): Member | null => readSession()?.member ?? null;
