/* Shared by the vote window's steps. */
import { formatShortDay, formatTime } from "@/utils/format";

/** "Sat 9 Jan 00:00", in Kampala time. */
export const nextVoteLabel = (date) => `${formatShortDay(date.toISOString())} ${formatTime(date.toISOString())}`;

/** The inner steps (buy, VIP, sign in): a header pinned at the top, the body scrolling under it. */
export const STEP_HEADER = "flex shrink-0 items-center gap-3 border-b border-border p-4 pr-16 sm:p-5 sm:pr-16";
export const STEP_BODY = "min-h-0 flex-1 overflow-y-auto overscroll-contain pb-[env(safe-area-inset-bottom)] [scrollbar-width:thin]";
