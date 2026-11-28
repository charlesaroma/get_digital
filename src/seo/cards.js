/* Which share card (1200 x 630) a page uses. Plain JavaScript so the build step and the browser
   agree. The cards are made by scripts/og-cards/gen.py and live in public/og. */
export const DEFAULT_CARD = "/og-image.png";

const PAGE_CARDS = { about: "about", partners: "partners", press: "press", blogs: "blogs", contact: "contact" };
const LEGAL = ["privacy", "terms", "voting-rules", "ticket-terms", "cookies"];

export function cardForPath(pathname = "/") {
  const [a, b, c] = pathname.replace(/\/+$/, "").split("/").filter(Boolean);
  if (!a) return DEFAULT_CARD;
  if (!b && PAGE_CARDS[a]) return `/og/${PAGE_CARDS[a]}.png`;
  if (a === "blogs" && b) return `/og/blog/${b}.png`;
  if (a === "press" && b) return `/og/press/${b}.jpg`;
  if (a === "vote" && c) return DEFAULT_CARD; // participants have no card of their own (demo)
  if (a === "vote" || a === "tickets") return `/og/${[a, b, c].filter(Boolean).join("/")}.jpg`;
  if (LEGAL.includes(a)) return `/og/legal/${a}.jpg`;
  return DEFAULT_CARD;
}
