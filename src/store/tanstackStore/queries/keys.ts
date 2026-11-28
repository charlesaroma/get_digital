/* Realm roots. The public site and the admin dashboard never share cache entries. */
export const siteRoot = ["site"] as const;
export const adminRoot = ["admin"] as const;
/** The signed-in voter's own answers (their vote standing, VIP pass). Cleared on sign out. */
export const memberRoot = (memberId: string) => ["member", memberId] as const;
