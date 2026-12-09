"""Color audit: does an approved look reach every element, with readable contrast?

    python whitelabel/audit_colors.py                     # blue, yellow and teal test logos
    python whitelabel/audit_colors.py --color "#C8102E"   # any logo color

For each logo color it uploads a one-color logo (the logo is measured, the AI is not called),
applies the chosen look to all three portals, then opens every page of the Partner, Client and Member
portals in light and dark mode in a real browser (Playwright). It reports:

  contrast  text under 4.5:1 (3:1 for large text) and icons under 3:1, against the real background
  off-brand saturated colors whose hue is far from the logo's, i.e. the original portal colors

Status colors (success, warning, danger, info) are listed separately, because they keep their meaning.
Runs on temporary data; nothing in whitelabel/data is touched. Exit code 1 if anything is found.

The Member Portal is the React app (build it first: npm run build:whitelabel in member-portal-redesign). Its pages
are checked at laptop and phone widths, because the two use different color sheets.
"""
import argparse
import colorsys
import io
import json
import os
import socket
import sys
import tempfile
import threading
import time
from collections import defaultdict
from pathlib import Path

os.environ["WL_DATA"] = tempfile.mkdtemp(prefix="wl-audit-")
sys.dont_write_bytecode = True
HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))

import uvicorn  # noqa: E402
from openpyxl import load_workbook  # noqa: E402
from PIL import Image, ImageDraw  # noqa: E402
from playwright.sync_api import sync_playwright  # noqa: E402

import colors as palette  # noqa: E402
import db as store  # noqa: E402
import options  # noqa: E402
import seed  # noqa: E402
import server  # noqa: E402

ACCOUNTS = {"partner": "partner01", "hr": "p01-client1", "member": "p01-c1-member1"}
# the Member Portal's pages (React routes under /member/) and the widths it is checked at (laptop, phone)
MEMBER_PAGES = ["", "claims", "claims/new", "claims/CC-CLM-26-10482", "card", "utilization", "hospitals", "doctor",
                "health", "help", "profile", "appointments", "salient", "discounts", "bmi"]
MEMBER_WIDTHS = (1440, 390)
PORTAL = {"partner": "partner", "hr": "client", "member": "member"}
# Hues the portals use for status (success, warning, danger, info). They are allowed to stay.
STATUS_HUES = {"success": (95, 165), "warning": (25, 55), "danger": (340, 15), "info": (195, 225)}

PAGE_JS = r"""
() => {
  const cv = document.createElement('canvas'); cv.width = cv.height = 1;
  const cx = cv.getContext('2d', { willReadFrequently: true });
  const cache = new Map();
  const rgba = (c) => {                    // any CSS color -> [r, g, b, a], through the canvas
    if (!c || c === 'transparent' || c === 'none') return [0, 0, 0, 0];
    if (cache.has(c)) return cache.get(c);
    cx.clearRect(0, 0, 1, 1); cx.fillStyle = '#000'; cx.fillStyle = c; cx.fillRect(0, 0, 1, 1);
    const d = cx.getImageData(0, 0, 1, 1).data, v = [d[0], d[1], d[2], d[3] / 255];
    cache.set(c, v); return v;
  };
  const COLOR = /(rgba?\([^)]*\)|color\([^)]*\)|oklab\([^)]*\)|oklch\([^)]*\)|#[0-9a-f]{3,8}\b)/gi;
  const hex = (c) => '#' + c.slice(0, 3).map(v => Math.round(v).toString(16).padStart(2, '0')).join('').toUpperCase();
  const name = (n) => (n.tagName.toLowerCase() + (n.id ? '#' + n.id : '') + [...n.classList].slice(0, 2).map(c => '.' + c).join('')).replace(/\s+/g, '');
  const sel = (el) => (el.parentElement && el.parentElement !== document.body ? name(el.parentElement) + ' > ' : '') + name(el);
  // the element must really be on top at its center (not clipped, covered or scrolled away)
  const onTop = (el, r) => {
    const x = r.left + r.width / 2, y = r.top + r.height / 2;
    if (x < 0 || y < 0 || x >= innerWidth || y >= innerHeight) return false;
    const hit = document.elementFromPoint(x, y);
    return !!hit && (hit === el || el.contains(hit) || hit.contains(el));
  };
  const opacity = (el) => { let o = 1; for (let n = el; n && n.nodeType === 1; n = n.parentElement) o *= +getComputedStyle(n).opacity; return o; };
  const visible = (el) => {
    const r = el.getBoundingClientRect();
    if (r.width < 2 || r.height < 2) return false;
    if (el.checkVisibility && !el.checkVisibility({ opacityProperty: true, visibilityProperty: true })) return false;
    const s = getComputedStyle(el);
    return !(s.clip === 'rect(0px, 0px, 0px, 0px)' || s.clipPath === 'inset(50%)');
  };

  const items = [], seen = {};
  const note = (prop, c, el) => {
    if (c[3] < 0.15) return;
    const key = prop + '|' + hex(c);
    const e = seen[key] || (seen[key] = { prop, color: hex(c), count: 0, where: [] });
    e.count++; const s = sel(el); if (e.where.length < 4 && !e.where.includes(s)) e.where.push(s);
  };
  for (const el of document.querySelectorAll('body *')) {
    if (/^(SCRIPT|STYLE|NOSCRIPT|TEMPLATE|OPTION)$/.test(el.tagName) || !visible(el)) continue;
    const s = getComputedStyle(el);
    const svgShape = el instanceof SVGElement && el.tagName !== 'svg';
    const bc = rgba(s.backgroundColor); if (!svgShape) note('background', bc, el);
    if (s.backgroundImage.includes('gradient')) (s.backgroundImage.match(COLOR) || []).forEach(c => note('gradient', rgba(c), el));
    if (!svgShape && parseFloat(s.borderTopWidth) > 0 && s.borderTopStyle !== 'none') note('border', rgba(s.borderTopColor), el);
    if (!svgShape && parseFloat(s.borderLeftWidth) > 0 && s.borderLeftStyle !== 'none') note('border', rgba(s.borderLeftColor), el);

    const text = [...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim());
    const svgText = el.tagName === 'text' && el.textContent.trim();
    if (svgShape) {
      note('svg', rgba(s.fill), el); note('svg', rgba(s.stroke), el);
      if (!svgText) continue;
    }
    const isIcon = el.matches('svg.ic');
    if (!(isIcon || svgText || text || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName))) continue;
    let fg = rgba(s.color);
    if (svgText) fg = rgba(s.fill);
    if (isIcon) {
      const shape = el.querySelector('path, circle, rect, line, polyline, polygon');
      if (!shape) continue;
      const ss = getComputedStyle(shape), st = rgba(ss.stroke), fi = rgba(ss.fill);
      fg = st[3] > 0 ? st : fi;
    } else if (!svgText) note('text', fg, el);
    if (fg[3] === 0 || (el.tagName === 'INPUT' && /^(checkbox|radio|range|color|hidden|file)$/.test(el.type))) continue;
    let r = el.getBoundingClientRect();
    if (text && !svgText) {                // the box of the words themselves, not of icons or avatars beside them
      const boxes = [...el.childNodes].filter(n => n.nodeType === 3 && n.textContent.trim()).flatMap(n => {
        const range = document.createRange(); range.selectNodeContents(n); return [...range.getClientRects()];
      }).filter(b => b.width > 1);
      if (boxes.length) {
        const left = Math.min(...boxes.map(b => b.left)), top = Math.min(...boxes.map(b => b.top));
        r = { left, top, width: Math.max(...boxes.map(b => b.right)) - left, height: Math.max(...boxes.map(b => b.bottom)) - top };
      }
    }
    if (!onTop(el, r) && !svgText) continue;
    const size = parseFloat(s.fontSize), large = size >= 24 || (size >= 18.6 && +s.fontWeight >= 700);
    const t = isIcon ? '(icon)' : (el.value || [...el.childNodes].filter(n => n.nodeType === 3).map(n => n.textContent).join(' ') || el.textContent).trim().slice(0, 40);
    items.push({ kind: isIcon ? 'icon' : 'text', sel: sel(el), text: t, fg: fg.slice(0, 3), alpha: fg[3] * opacity(el),
                 need: isIcon || large ? 3 : 4.5, rect: [r.left, r.top, r.width, r.height],
                 disabled: el.matches(':disabled, [aria-disabled="true"]') || !!el.closest(':disabled') });
  }
  return { items, colors: Object.values(seen) };
}
"""


# Hides all text and icons, so a screenshot shows only what each one sits on.
HIDE_CSS = """
*, *::before, *::after { color: transparent !important; -webkit-text-fill-color: transparent !important;
  text-shadow: none !important; caret-color: transparent !important; transition: none !important; }
svg.ic { visibility: hidden !important; }
svg text { fill: transparent !important; }
::placeholder { color: transparent !important; }
"""


def measure(png_bytes, items):
    """Contrast of each text and icon against the pixels under it (second-worst sample)."""
    shot = Image.open(io.BytesIO(png_bytes)).convert("RGB")
    width, height = shot.size
    low = []
    for it in items:
        x, y, w, h = it["rect"]
        samples = []
        for fx in (0.15, 0.32, 0.5, 0.68, 0.85):
            for fy in (0.3, 0.5, 0.7):
                px, py = int(x + w * fx), int(y + h * fy)
                if 0 <= px < width and 0 <= py < height:
                    samples.append(shot.getpixel((px, py)))
        if not samples:
            continue
        a = min(1.0, it["alpha"])
        found = []
        for bg in samples:
            fg = tuple(f * a + b * (1 - a) for f, b in zip(it["fg"], bg))
            found.append((palette.contrast(palette.to_hex(fg), palette.to_hex(bg)), palette.to_hex(fg), palette.to_hex(bg)))
        found.sort()
        ratio, fg, bg = found[1] if len(found) > 2 else found[0]
        if ratio < it["need"] - 0.05:
            low.append({**it, "ratio": round(ratio, 2), "fg": fg, "bg": bg})
    return low


def hue_sat_light(h):
    r, g, b = (v / 255 for v in palette.rgb(h))
    hue, light, sat = colorsys.rgb_to_hls(r, g, b)
    return hue * 360, sat, light


def hue_gap(a, b):
    d = abs(a - b) % 360
    return min(d, 360 - d)


def in_range(h, lo, hi):
    return lo <= h <= hi if lo <= hi else h >= lo or h <= hi


def logo_png(color):
    """One color, or several separated by commas (drawn as stacked bands, largest first)."""
    image = Image.new("RGBA", (200, 200), (0, 0, 0, 0))
    draw = ImageDraw.Draw(image)
    parts = [c.strip() for c in color.split(",")]
    for i, c in enumerate(parts):
        draw.pieslice((10, 10, 190, 190), 90 + 360 * i / len(parts) * (0.6 if i else 1),
                      90 + 360 * (i + 1) / len(parts), fill=c) if i else draw.ellipse((10, 10, 190, 190), fill=c)
    out = io.BytesIO()
    image.save(out, "PNG")
    return out.getvalue()


def free_port():
    with socket.socket() as s:
        s.bind(("127.0.0.1", 0))
        return s.getsockname()[1]


def prepare():
    store.ROUNDS = 1000
    seed.create()
    data = store.load()
    for u in data["users"]:
        u["must_change"] = False
    store.save(data)
    book = load_workbook(store.SHEET, read_only=True)
    found = {r[4]: r[5] for r in book["Logins"].iter_rows(min_row=2, values_only=True)}
    book.close()
    server.ask_with_retry = lambda *_: (_ for _ in ()).throw(server.AIError("audit: logo is measured"))
    return found


def brand(color, look):
    """Measure the logo and apply one look to all three portals, as the admin would."""
    png = logo_png(color)
    base = server.read_logo(png, "Audit partner")
    base["batches"] = max(1, (look + 2) // 3)          # designs after the third come from "Refresh"
    data = store.load()
    p = store.partner(data, "p01")
    p["palette"], p["applied"] = base, {}
    store.LOGOS.mkdir(parents=True, exist_ok=True)     # the logo too, as an upload stores it
    p["logo"] = "p01.png"
    (store.LOGOS / p["logo"]).write_bytes(png)
    for portal in options.PORTALS:
        o = options.find(base, look) or options.find(base, 0)
        p["applied"][portal] = {"n": o["n"], "label": o["name"], "colors": o["colors"],
                                "design": o["design"], "default": o["default"]}
    store.save(data)
    o = options.find(base, look) or options.find(base, 0)
    return None if o["default"] else o["colors"]


def pages(folder):
    return sorted(f.name for f in (HERE.parent / folder).glob("*.html") if f.name != "login.html")


def set_theme(page, folder, theme):
    if folder == "member":                  # the React app keeps its choice in mp-theme and <html data-theme>
        page.evaluate("t => { localStorage.setItem('mp-theme', t); document.documentElement.dataset.theme = t; }", theme)
    else:
        page.evaluate("t => window.CC && CC.prefs.theme !== t && CC.setPref('theme', t)", theme)


def audit(color, look, passwords, url, browser, only, portals=None):
    colors = brand(color, look)
    if colors is None:
        return None, None, None
    hues =[hue_sat_light(c)[0] for c in colors.values() if isinstance(c, str) and hue_sat_light(c)[1] > 0.2]
    results = []
    for folder, username in ACCOUNTS.items():
        if portals and PORTAL[folder] not in portals:
            continue
        member = folder == "member"
        for width in MEMBER_WIDTHS if member else (1440,):
            context = browser.new_context(viewport={"width": width, "height": 900}, reduced_motion="reduce")
            r = context.request.post(url + "/api/login", data={"username": username, "password": passwords[username]})
            assert r.ok, r.text()
            page = context.new_page()
            for name in MEMBER_PAGES if member else pages(folder):
                if only and only not in name:
                    continue
                page.goto("%s/%s/%s" % (url, folder, name))
                page.wait_for_load_state("networkidle")
                if member:
                    page.wait_for_timeout(2500)          # the demo API answers after a short delay, the intro fades
                for theme in ("light", "dark"):
                    page.set_viewport_size({"width": width, "height": 900})
                    set_theme(page, folder, theme)
                    tall = page.evaluate("Math.min(document.documentElement.scrollHeight, 5000)")
                    page.set_viewport_size({"width": width, "height": max(900, tall)})   # whole page, no scrolling
                    page.wait_for_timeout(700)
                    found = page.evaluate(PAGE_JS)
                    hide = page.add_style_tag(content=HIDE_CSS)
                    page.wait_for_timeout(50)
                    shot = page.screenshot()
                    hide.evaluate("e => e.remove()")
                    label = (name or "home") + (" @%d" % width if member else "")
                    results.append({"portal": PORTAL[folder], "page": label, "theme": theme,
                                    "low": measure(shot, found["items"]), "colors": found["colors"]})
            context.close()
    return colors, hues, results


def report(color, colors, hues, results):
    print("\n" + "=" * 100)
    print("Logo %s  ->  look colors %s" % (color, ", ".join("%s %s" % kv for kv in colors.items() if isinstance(kv[1], str))))
    contrast = defaultdict(lambda: {"pages": set(), "item": None})
    for r in results:
        for item in r["low"]:
            if item["disabled"]:          # WCAG does not require contrast for disabled controls
                continue
            key = (r["portal"], r["theme"], item["kind"], item["sel"], item["fg"], item["bg"])
            contrast[key]["pages"].add(r["page"])
            contrast[key]["item"] = item
    off, status = defaultdict(lambda: {"count": 0, "where": set(), "pages": set()}), defaultdict(lambda: {"count": 0, "where": set()})
    for r in results:
        for c in r["colors"]:
            h, s, l = hue_sat_light(c["color"])
            if s < 0.3 or not 0.12 < l < 0.9 or not hues or min(hue_gap(h, x) for x in hues) <= 35:
                continue
            kind = next((k for k, (lo, hi) in STATUS_HUES.items() if in_range(h, lo, hi)), None)
            target = status if kind else off
            e = target[(r["portal"], r["theme"], c["prop"], c["color"], kind)]
            e["count"] += c["count"]
            e["where"].update(c["where"])
            if not kind:
                e["pages"].add(r["page"])

    print("\nCONTRAST (%d groups)" % len(contrast))
    for (portal, theme, kind, sel, fg, bg), v in sorted(contrast.items(), key=lambda kv: kv[1]["item"]["ratio"]):
        it = v["item"]
        print("  %-7s %-5s %4.2f<%-3s %s on %s  %-4s %s  %r  [%s]%s" % (
            portal, theme, it["ratio"], it["need"], fg, bg, kind, sel[:70], it["text"][:30],
            ", ".join(sorted(v["pages"]))[:60], "  (disabled)" if it["disabled"] else ""))
    print("\nOFF-BRAND (%d groups)" % len(off))
    for (portal, theme, prop, col, _), v in sorted(off.items(), key=lambda kv: -kv[1]["count"]):
        print("  %-7s %-5s %-10s %s x%-4d %s  [%s]" % (portal, theme, prop, col, v["count"],
              " | ".join(sorted(v["where"]))[:110], ", ".join(sorted(v["pages"]))[:50]))
    print("\nSTATUS COLORS kept (%d groups, for review)" % len(status))
    for (portal, theme, prop, col, kind), v in sorted(status.items(), key=lambda kv: -kv[1]["count"])[:40]:
        print("  %-7s %-5s %-8s %-10s %s x%-4d %s" % (portal, theme, kind, prop, col, v["count"], " | ".join(sorted(v["where"]))[:100]))
    return len(contrast) + len(off)


def main():
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("--color", action="append", help="logo color(s); default: blue, yellow, teal")
    parser.add_argument("--look", type=int, default=1, help="look number to apply (1 Signature, 2 Bold, 3 Fresh)")
    parser.add_argument("--page", default="", help="only pages whose file name contains this text")
    parser.add_argument("--portal", action="append", choices=sorted(set(PORTAL.values())), help="only these portals")
    parser.add_argument("--json", help="also write the raw results to this file")
    args = parser.parse_args()
    passwords = prepare()
    port = free_port()
    threading.Thread(target=uvicorn.run, args=(server.app,), daemon=True,
                     kwargs={"host": "127.0.0.1", "port": port, "log_level": "warning"}).start()
    url = "http://127.0.0.1:%d" % port
    for _ in range(100):
        try:
            socket.create_connection(("127.0.0.1", port), timeout=0.2).close()
            break
        except OSError:
            time.sleep(0.1)
    problems, raw = 0, []
    with sync_playwright() as p:
        try:
            browser = p.chromium.launch()
        except Exception:
            browser = p.chromium.launch(channel="msedge")
        for color in args.color or ["#1E5BD8", "#F2C200", "#0F9D8A"]:
            colors, hues, results = audit(color, args.look, passwords, url, browser, args.page, args.portal)
            if colors is None:
                print("\nLogo %s is treated as black and white: only Default (the original colors) is offered. Skipped." % color)
                continue
            problems += report(color, colors, hues, results)
            raw.append({"logo": color, "colors": colors, "results": results})
        browser.close()
    if args.json:
        Path(args.json).write_text(json.dumps(raw, indent=1), encoding="utf-8")
    print("\n%d problem groups." % problems)
    sys.exit(1 if problems else 0)


if __name__ == "__main__":
    main()
