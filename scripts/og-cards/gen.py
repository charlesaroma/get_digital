"""Share cards (1200x630) in the GetDigital256 style. Run from the repo root:
   python3 scripts/og-cards/gen.py            (needs: pip install playwright pillow; a Chrome or Chromium)
Writes public/og/vote.jpg, tickets.jpg, vote/<campaign>.jpg, vote/<campaign>/<nominee>.jpg,
tickets/<event>.jpg, legal/<slug>.jpg (the page is /<slug>) and press/<slug>.jpg from src/data. The page text for a card
lives in the CARDS list below, so a new campaign or event needs only a re-run."""
import base64, html, json, os, sys
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(os.environ.get("GD_ROOT", ".")).resolve()
OUT = Path(os.environ.get("GD_OUT", ROOT / "public" / "og"))
DATA = ROOT / "src" / "data"
b64 = lambda p: base64.b64encode(Path(p).read_bytes()).decode()
FONT_D = b64(ROOT / "public/fonts/unbounded-latin-var.woff2")
FONT_M = b64(ROOT / "public/fonts/manrope-latin-var.woff2")
LOGO = b64(ROOT / "public/logo/gd-logo-primary-dark.svg")
MARK = b64(ROOT / "public/logo/gd-mark-primary-dark.svg")
esc = html.escape

def hexes():
    # honeycomb, same feel as the site cards
    return ('<svg class="hx" width="1200" height="630" xmlns="http://www.w3.org/2000/svg"><defs><pattern id="p" width="69.28" height="120" patternUnits="userSpaceOnUse" patternTransform="translate(10 5)">'
            '<path d="M34.64 0 69.28 20v40L34.64 80 0 60V20Z M0 80l34.64 20v20M69.28 80 34.64 100" fill="none" stroke="#f9b012" stroke-opacity=".13" stroke-width="1.6"/></pattern></defs>'
            '<rect width="1200" height="630" fill="url(#p)"/></svg>')

def card(kicker, title, sub="", foot="gd256.org", initials=None):
    size = 76 if len(title) <= 16 else 58 if len(title) <= 28 else 48 if len(title) <= 48 else 40
    art = (f'<div class="init"><span>{esc(initials)}</span></div>' if initials else f'<img class="mark" src="data:image/svg+xml;base64,{MARK}">')
    return f"""<!doctype html><meta charset=utf-8><style>
@font-face{{font-family:U;src:url(data:font/woff2;base64,{FONT_D});font-weight:200 900}}
@font-face{{font-family:M;src:url(data:font/woff2;base64,{FONT_M});font-weight:200 800}}
*{{margin:0;box-sizing:border-box}} body{{width:1200px;height:630px;background:#171828;position:relative;overflow:hidden;font-family:M}}
.hx{{position:absolute;inset:0}} .logo{{position:absolute;left:72px;top:60px;height:60px}}
.mark{{position:absolute;right:-150px;top:50%;transform:translateY(-50%);height:380px;width:auto}}
.init{{position:absolute;right:80px;top:50%;transform:translateY(-50%);width:380px;height:439px;background:#f9b012;clip-path:polygon(50% 0,100% 25%,100% 75%,50% 100%,0 75%,0 25%);display:grid;place-items:center}}
.init span{{font:800 150px U;color:#171828;letter-spacing:-4px}}
.t{{position:absolute;left:72px;top:150px;bottom:110px;width:610px;display:flex;flex-direction:column;justify-content:center}}
.k{{color:#f9b012;font:800 22px M;letter-spacing:3px;text-transform:uppercase;margin-bottom:22px}}
h1{{font:700 {size}px/1.08 U;color:#fff;letter-spacing:-1.5px}}
.s{{color:#b8bccd;font:500 26px/1.4 M;margin-top:22px}}
.f{{position:absolute;left:72px;bottom:56px;color:#f9b012;font:800 26px M;letter-spacing:.5px}}
</style><body>{hexes()}<img class="logo" src="data:image/svg+xml;base64,{LOGO}">
<div class="t"><div class="k">{esc(kicker)}</div><h1>{esc(title)}</h1>{f'<div class="s">{esc(sub)}</div>' if sub else ''}</div>
<div class="f">{esc(foot)}</div>{art}</body>"""

def ini(name):
    w = [x for x in name.split() if x]
    return (w[0][0] + (w[-1][0] if len(w) > 1 else "")).upper()

def fmt(iso):
    from datetime import datetime
    d = datetime.fromisoformat(iso.replace("Z", "+00:00")); return f"{d.day} {d.strftime('%B %Y')}"

polls = json.load(open(DATA / "polls.json")); noms = json.load(open(DATA / "nominees.json"))
events = json.load(open(DATA / "events.json")); legal = json.load(open(DATA / "legal.json")); press = json.load(open(DATA / "press.json"))
CARDS = [("vote", card("Vote", "Back the people making technology useful", "Free to vote, every day.", "gd256.org/vote")),
         ("tickets", card("Events and tickets", "Workshops, clinics and celebrations", "Free and paid tickets.", "gd256.org/tickets"))]
for p in polls:
    sub = {"open": f"Voting closes {fmt(p['closesAt'])}", "scheduled": f"Opens {fmt(p['opensAt'])}", "closed": "Results are in"}.get(p["status"], "")
    CARDS.append((f"vote/{p['slug']}", card("Vote free every day" if p["status"] == "open" else "Campaign", p["title"], sub, f"gd256.org/vote/{p['slug']}")))
for e in events:
    CARDS.append((f"tickets/{e['slug']}", card(f"{e['category']} · {e['city']}", e["title"], fmt(e["startsAt"]), f"gd256.org/tickets/{e['slug']}")))
for d in legal.values():
    CARDS.append((f"legal/{d['slug']}", card("Legal", d["title"], "", f"gd256.org/{d['slug']}")))
for r in press:
    CARDS.append((f"press/{r['slug']}", card("Press release", r["title"], "", f"gd256.org/press/{r['slug']}")))

only = sys.argv[1] if len(sys.argv) > 1 else None
with sync_playwright() as pw:
    br = pw.chromium.launch(executable_path=os.environ.get("CHROME") or None)
    pg = br.new_page(viewport={"width": 1200, "height": 630})
    for rel, doc in CARDS:
        if only and only not in rel: continue
        out = OUT / f"{rel}.jpg"; out.parent.mkdir(parents=True, exist_ok=True)
        pg.set_content(doc); pg.evaluate("document.fonts.ready")
        pg.screenshot(path=str(out), type="jpeg", quality=88)
    br.close()
print(len(CARDS), "cards")
