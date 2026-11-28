/* Runs after `vite build`. Writes one HTML file per page into dist/ (dist/about/index.html,
   dist/vote/<campaign>/<nominee>/index.html and so on) with that page's own title, summary and share
   card already in the tags. WhatsApp, Facebook, X, LinkedIn and Telegram do not run JavaScript, so
   this is what they read. Netlify, Cloudflare Pages and Nginx (try_files $uri $uri/index.html)
   serve these files before the single page app fallback.
   Content that is added later through the API is covered by deploy/seo/seo-meta.mjs on the server. */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { cardForPath } from "../src/seo/cards.js";

// Preview links must point at the site they are served from. SITE_URL wins; Netlify sets URL to the
// site's main address (gd256.netlify.app now, gd256.org once that domain is attached).
process.env.SITE_URL ||= process.env.URL || "https://gd256.org";
const { render } = await import("../deploy/seo/seo-meta.mjs");

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const dist = process.env.GD_DIST ? path.resolve(process.env.GD_DIST) : path.join(root, "dist");
const read = (f) => JSON.parse(readFileSync(path.join(root, "src/data", f), "utf8"));
const template = readFileSync(path.join(dist, "index.html"), "utf8");

const pages = read("pages.json");
const blogs = read("blogs.json").filter((p) => p.status === "published");
const press = read("press.json");
const polls = read("polls.json").filter((p) => p.status !== "draft");
const events = read("events.json").filter((e) => e.status !== "draft");
const legal = Object.values(read("legal.json"));

const routes = [];
const add = (route, meta) => routes.push({ route, meta });

for (const key of ["about", "partners", "press", "blogs", "vote", "tickets"]) add(`/${key}`, { title: pages[key].title, description: pages[key].text });
add("/contact", { title: "Contact", description: pages.contact.text });
for (const d of legal) add(`/${d.slug}`, { title: d.title, description: d.summary });
for (const p of blogs) add(`/blogs/${p.slug}`, { title: p.title, description: p.excerpt, type: "article", publishedTime: p.publishedAt, modifiedTime: p.updatedAt, imageAlt: p.imageAlt, fallbackImage: p.image || `/images/blog/${p.slug}.webp` });
for (const r of press) add(`/press/${r.slug}`, { title: r.title, description: r.summary, type: "article", publishedTime: r.publishedAt });
for (const poll of polls) {
  add(`/vote/${poll.slug}`, { title: poll.title, description: poll.summary });
}
for (const e of events) add(`/tickets/${e.slug}`, { title: e.title, description: e.summary });

// The home page is index.html itself, so it also becomes the fallback for unknown addresses.
add("/", {});

let written = 0;
for (const { route, meta } of routes) {
  const card = cardForPath(route);
  const image = existsSync(path.join(dist, card)) ? card : meta.fallbackImage && existsSync(path.join(dist, meta.fallbackImage)) ? meta.fallbackImage : undefined;
  if (!image) console.warn(`No share card for ${route}: using the site card`);
  const { fallbackImage, ...rest } = meta;
  const extra = {};
  if (image) extra.image = image;
  if (meta.title && !rest.imageAlt) extra.imageAlt = `${meta.title}, GetDigital256`;
  const html = render(template, route, { ...rest, ...extra });
  const file = path.join(dist, route === "/" ? "" : route, "index.html");
  mkdirSync(path.dirname(file), { recursive: true });
  writeFileSync(file, html);
  written += 1;
}
console.log(`Link previews: wrote ${written} pages into dist/ for ${process.env.SITE_URL}`);
