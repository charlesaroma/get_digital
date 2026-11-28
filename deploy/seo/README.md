# Link previews and SEO on the live server

## Why this is needed

The website is a single page app. Google runs the JavaScript and reads each page's own title and
image, but WhatsApp, Facebook, X, LinkedIn and Telegram do not. Without server help every shared
link shows the general GetDigital card.

`seo-meta.mjs` fixes that: the Express server writes the right tags into `index.html` for each
page before sending it. Nothing changes for visitors.

| Page | Preview title | Preview text | Preview image |
|---|---|---|---|
| `/blogs/:slug` | Guide title | Excerpt | Cover photo (1200 × 630 is best) |
| `/press/:slug` | Release title | Summary | Release photo, else the site card |
| `/vote/:campaign` | Campaign title | Summary | Campaign photo |
| `/vote/:campaign/:nominee` | Vote for {name} | Category, campaign, headline | Nominee photo, else campaign photo |
| `/tickets/:event` | Event title | Summary | Event photo |
| Anything else | Site title | Site description | `/og-image.png` |

## Built in previews (works on any host, no server code)

`npm run build` now ends with `scripts/prerender-meta.mjs`, which writes a page file for every guide,
press release, campaign, nominee, event and legal page (57 today) with its own title, summary and share
card already in the tags. Netlify, Cloudflare Pages and Nginx (`try_files $uri $uri/index.html /index.html`,
already set in `gd256.org.nginx.conf`) serve those files first, so WhatsApp, Facebook, X, LinkedIn and
Telegram show the right preview with no Express change. Anything published later through the API is still
covered by `seo-meta.mjs` below.

Share cards (1200 x 630, `public/og/`): the five main pages and the four guides were already there. Run
`python3 scripts/og-cards/gen.py` (needs `pip install playwright pillow`) after adding a campaign, nominee,
event or press release to make its card, then rebuild. A "Vote for ..." card is made for every nominee.
Which card a page uses is decided in one place, `src/seo/cards.js`.

## Set up

1. Build the site: `npm run build`, which writes `dist/`.
2. In the Express app, after the API routes and static files:
   ```js
   import { seoMeta, exampleLookup } from "./seo-meta.mjs";
   app.use(express.static(DIST, { index: false }));
   app.get("*", seoMeta({ distDir: DIST, lookup: exampleLookup({ Blog, Press, Poll, Nominee, Event }) }));
   ```
3. In Nginx, send page requests to Node instead of serving `index.html` directly. In
   `deploy/gd256.org.nginx.conf` replace the last `location /` block with:
   ```nginx
   location / {
       try_files $uri @app;
   }
   location @app {
       proxy_pass http://127.0.0.1:5000;
       proxy_set_header Host $host;
       proxy_set_header X-Forwarded-Proto $scheme;
   }
   ```
   Files that exist (scripts, images, fonts) are still served by Nginx.
4. Check a link with the Facebook Sharing Debugger and the LinkedIn Post Inspector. WhatsApp
   caches previews, so add `?v=2` to the link when testing a change.

## Sitemap

`public/sitemap.xml` is built from `src/data` for now. Once the API is live, have the server answer
`/sitemap.xml` from the database (published guides, press releases, open campaigns and their
nominees, events, and the five legal pages) so new pages appear without a rebuild.

## Payments (votes and tickets)

The browser never decides that something is paid. The server creates the order, sends the buyer to
the payment partner's page (for example Pesapal or Flutterwave: MTN MoMo, Airtel Money, card) and
adds votes or issues tickets only when the partner's server confirms the payment (IPN or webhook).
