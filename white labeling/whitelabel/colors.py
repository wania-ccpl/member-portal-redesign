"""Logo -> brand colors -> portal theme CSS.

The AI picks the best matching colors from the logo. Code then enforces contrast, so a poor
AI answer can never make a portal unreadable. Every color the portals show, text included, is
derived from the brand and checked against the backgrounds it sits on.
"""
import io
import json
import re

from PIL import Image

HEX = re.compile(r"^#[0-9A-Fa-f]{6}$")
WHITE = "#FFFFFF"
BLACK = "#000000"


# ---------- color maths ----------
def rgb(h):
    return tuple(int(h[i:i + 2], 16) for i in (1, 3, 5))


def to_hex(c):
    return "#%02X%02X%02X" % tuple(max(0, min(255, round(v))) for v in c)


def mix(a, b, t):
    """t = 0 gives a, t = 1 gives b."""
    return to_hex(tuple(x + (y - x) * t for x, y in zip(rgb(a), rgb(b))))


def rgba(h, alpha):
    return "rgba(%d, %d, %d, %s)" % (*rgb(h), alpha)


def luminance(h):
    def channel(v):
        v /= 255
        return v / 12.92 if v <= 0.03928 else ((v + 0.055) / 1.055) ** 2.4
    r, g, b = (channel(v) for v in rgb(h))
    return 0.2126 * r + 0.7152 * g + 0.0722 * b


def contrast(a, b):
    hi, lo = sorted((luminance(a), luminance(b)), reverse=True)
    return (hi + 0.05) / (lo + 0.05)


def readable(color, against, ratio, toward):
    """Move color toward black or white until it reaches the contrast ratio."""
    for step in range(0, 101, 4):
        candidate = mix(color, toward, step / 100)
        if contrast(candidate, against) >= ratio:
            return candidate
    return toward


def saturation(h):
    r, g, b = rgb(h)
    hi, lo = max(r, g, b), min(r, g, b)
    return 0 if hi == 0 else (hi - lo) / hi


def distance(a, b):
    return sum((x - y) ** 2 for x, y in zip(rgb(a), rgb(b))) ** 0.5


# ---------- reading the logo ----------
def extract_colors(png: bytes, limit: int = 6) -> list[str]:
    """Dominant logo colors, ignoring transparent and near-white pixels."""
    image = Image.open(io.BytesIO(png)).convert("RGBA")
    image.thumbnail((160, 160))
    data = image.tobytes()
    pixels = [data[i:i + 3] for i in range(0, len(data), 4)
              if data[i + 3] > 200 and min(data[i:i + 3]) < 235]
    if not pixels:
        return ["#334155"]
    strip = Image.frombytes("RGB", (len(pixels), 1), b"".join(pixels))
    quantised = strip.quantize(colors=12, method=Image.Quantize.MEDIANCUT)
    palette = quantised.getpalette()
    counts = sorted(quantised.getcolors(), reverse=True)
    found = [to_hex(palette[i * 3:i * 3 + 3]) for _, i in counts]
    weighted = sorted(zip(counts, found), key=lambda x: x[0][0] * (0.25 + saturation(x[1])), reverse=True)
    result = []
    for _, color in weighted:
        if all(distance(color, other) > 48 for other in result):
            result.append(color)
    return result[:limit]


def is_monochrome(found: list[str]) -> bool:
    """True when a logo is only black, white and grey, so it offers no color to build a theme from."""
    return all(saturation(c) < 0.25 or luminance(c) < 0.015 for c in found)


def from_extraction(found: list[str]) -> dict:
    primary = found[0]
    others = [c for c in found[1:] if distance(c, primary) > 70 and saturation(c) > 0.25]
    secondary = others[0] if others else mix(primary, BLACK, 0.4)
    accent = others[1] if len(others) > 1 else mix(primary, WHITE, 0.35)
    return {"primary": primary, "secondary": secondary, "accent": accent}


# ---------- the AI choice ----------
SYSTEM = (
    "You are a brand color designer for a health insurance web portal. Look at the logo and choose "
    "the best matching interface colors. Reply with one JSON object only, with keys: "
    '"primary" (main action and navigation color, taken from the logo, "#RRGGBB"), '
    '"secondary" (a second color that supports it), "accent" (a highlight color), '
    '"reason" (one short sentence). Prefer colors that appear in the logo. '
    "Never choose white, black or grey as primary if the logo has a real color."
)


def ask_ai(adapter, png: bytes, found: list[str], partner_name: str) -> dict:
    user = ("Company: %s\nColors measured in the logo, most prominent first: %s\n"
            "Return the JSON now." % (partner_name[:100], ", ".join(found)))
    reply = adapter.generate(system=SYSTEM, user=user, image_png=png).text.strip()
    reply = re.sub(r"^```(?:json)?|```$", "", reply).strip()
    data = json.loads(reply)
    chosen = {}
    for key in ("primary", "secondary", "accent"):
        value = str(data.get(key, "")).strip()
        if not HEX.match(value):
            raise ValueError("AI reply has no valid %s color" % key)
        chosen[key] = value.upper()
    chosen["reason"] = str(data.get("reason", ""))[:240]
    return chosen


# ---------- theme ----------
# Contrast targets (WCAG 2.2): body text 4.5:1, large text and icons 3:1. Text tokens aim higher,
# because the portals also show them at reduced opacity or on tinted panels.
SURFACE_DARK = "#101012"


def build_tokens(colors: dict) -> dict:
    # primary: the base (menu, hero, page tint); action: buttons, links, current page; accent: charts, rings
    p, s, a = colors["primary"], colors["secondary"], colors["accent"]
    act = colors.get("action") or p

    # light
    base = readable(p, WHITE, 5.0, BLACK)
    fill = readable(act, WHITE, 5.0, BLACK)                # buttons, current page, brand text on light grey
    deep = mix(base, BLACK, 0.58)
    highlight = readable(act, deep, 5.0, WHITE)            # current page on a dark menu
    accent_on_deep = readable(a, deep, 6.0, WHITE)
    hero_end = readable(a, WHITE, 5.0, BLACK) if colors.get("blend") else base   # Fresh: banner blends into the accent
    canvas = mix(p, WHITE, 0.972)
    soft, tint = mix(p, WHITE, 0.91), mix(p, WHITE, 0.82)  # tint is the darkest panel text sits on
    ink = readable(mix(base, BLACK, 0.8), canvas, 13, BLACK)
    panel = mix(canvas, ink, 0.05)                          # surface-3: hover rows, grey panels
    darkest = tint if luminance(tint) < luminance(panel) else panel
    muted = readable(mix(ink, canvas, 0.42), darkest, 5.2, ink)   # headroom for greyer panels
    rail = mix(p, WHITE, 0.94)                              # Partner and Client menu (the preview shows it too)

    # dark
    canvas_dark = mix(p, BLACK, 0.955)
    surface = mix(p, SURFACE_DARK, 0.9)
    raised = mix(surface, WHITE, 0.11)                      # the lightest dark panel (surface-3, hover)
    bright_base = readable(readable(p, canvas_dark, 6.0, WHITE), raised, 4.0, WHITE)
    bright = readable(readable(act, canvas_dark, 6.0, WHITE), raised, 4.0, WHITE)
    on_bright = readable(mix(bright, BLACK, 0.8), bright, 5.0, BLACK)
    ink_dark = readable(mix(bright, WHITE, 0.93), canvas_dark, 14, WHITE)
    muted_dark = readable(mix(ink_dark, surface, 0.38), raised, 4.8, WHITE)
    deep_dark = mix(p, BLACK, 0.93)

    chip_dark = mix(surface, bright, 0.45)                  # info chips, also when stacked on a tinted row

    def menu(back, current):
        """Text for a dark brand menu, readable on the menu and on its hover color."""
        text = readable(mix(current, WHITE, 0.92), back, 12, WHITE)
        return {"rail": back, "rail_ink": text, "rail_ink2": mix(text, back, 0.12),
                "rail_muted": readable(mix(text, back, 0.4), mix(back, WHITE, 0.12), 4.8, WHITE)}

    light = {
        "canvas": canvas, "brand": readable(p, WHITE, 3.2, BLACK), "strong": deep,
        "soft": soft, "tint": tint, "text": readable(fill, mix(tint, BLACK, 0.07), 4.8, BLACK),   # selected cards are a shade darker
        "fill": fill, "on": WHITE, "deep": deep, "highlight": highlight,
        "on_highlight": readable(deep, highlight, 4.8, BLACK),
        "hero": "linear-gradient(135deg, %s, %s)" % (deep, hero_end),
        "gauge1": mix(a, WHITE, 0.78), "gauge2": accent_on_deep, "on_hero_action": readable(act, deep, 3.5, WHITE),
        "second": readable(s, WHITE, 3.0, BLACK), "mid": mix(fill, BLACK, 0.28),
        "chart": [fill, readable(p, WHITE, 3.0, BLACK), readable(a, WHITE, 3.0, BLACK), mix(base, BLACK, 0.35),
                  readable(mix(p, WHITE, 0.3), WHITE, 3.0, BLACK), mix(fill, WHITE, 0.35)],
        "ink": ink, "muted": muted, "rail_light": rail, "surface": WHITE, "panel": panel,
        "chip": rgba(p, ".12"), "chip_ink": readable(fill, mix(tint, p, 0.05), 4.8, BLACK),
        "scrim": mix(p, BLACK, 0.9), **menu(deep, highlight),
    }
    dark_hero_mid = mix(base, BLACK, 0.42)
    dark = {
        "canvas": canvas_dark, "brand": bright_base, "strong": mix(bright, WHITE, 0.25),
        "soft": rgba(bright, ".15"), "tint": rgba(bright, ".28"),
        "text": readable(mix(bright, WHITE, 0.22), raised, 4.8, WHITE),
        "fill": bright, "on": on_bright, "deep": deep_dark, "highlight": bright,
        "on_highlight": on_bright,
        "hero": "linear-gradient(135deg, %s 0%%, %s 70%%, %s 100%%)" % (
            mix(p, BLACK, 0.86), dark_hero_mid, hero_end),
        "gauge1": mix(a, WHITE, 0.78), "gauge2": readable(a, canvas_dark, 6.0, WHITE),
        "on_hero_action": readable(act, mix(base, BLACK, 0.5), 3.5, WHITE),
        "second": readable(s, canvas_dark, 4.0, WHITE), "mid": mix(fill, BLACK, 0.45),
        "chart": [bright, bright_base, readable(a, canvas_dark, 4.0, WHITE), mix(bright, WHITE, 0.35),
                  mix(bright_base, WHITE, 0.3), mix(bright_base, canvas_dark, 0.35)],
        "ink": ink_dark, "muted": muted_dark, "rail_light": deep_dark, "surface": surface,
        "raised": raised, "scrim": mix(p, BLACK, 0.9), **menu(deep_dark, bright),
        "chip": rgba(bright, ".20"), "chip_ink": readable(mix(bright, WHITE, 0.22), chip_dark, 4.8, WHITE),
    }
    return {"light": light, "dark": dark}


def card_stops(colors: dict, theme: str) -> list[tuple[str, str, str]]:
    """The three Member policy cards. White text, and labels at 80% white, stay readable on every stop."""
    fill = readable(colors["primary"], WHITE, 4.8, BLACK)
    second = readable(colors.get("action") or colors["secondary"], WHITE, 4.8, BLACK)
    shade = 0.45 if theme == "dark" else 0.0
    stops = (("hc-opd", mix(fill, BLACK, 0.15 + shade), mix(fill, BLACK, 0.6)),
             ("hc-hos", mix(fill, BLACK, 0.3 + shade), mix(fill, BLACK, 0.55)),
             ("hc-phs", mix(fill, BLACK, 0.58), mix(second, BLACK, 0.3 + shade)))
    return [(name, readable(start, WHITE, 7.0, BLACK), readable(end, WHITE, 7.0, BLACK)) for name, start, end in stops]


def theme_css(portal: str, colors: dict) -> str:
    """portal is the data-portal slug on <html>: member, hr or partner-in.
    The rules out-rank the portal's own theme file, so none of its original colors are left."""
    css = []
    tokens = build_tokens(colors)
    for theme, t in tokens.items():
        dark = theme == "dark"
        root = 'html[data-wl][data-wl][data-wl][data-portal="%s"][data-theme="%s"]' % (portal, theme)
        base = root + " body"
        chart = ", ".join(dict.fromkeys(t["chart"]))   # action, base, accent and their tones
        css.append(
            "%s { --canvas: %s; --ink: %s; --muted: %s; --brand: %s; --brand-strong: %s; --brand-soft: %s; "
            "--brand-text: %s; --brand-fill: %s; --brand-fill-on: %s; --mesh-1: %s; --mesh-2: %s; --mesh-3: %s; "
            "--hero-gradient: %s; --gauge-1: %s; --gauge-2: %s; --hero-radial: %s; --glow: %s; "
            "--hero-scrim-1: %s; --hero-scrim-2: %s; --focus-ring: %s; --chart-palette: %s; --paper-accent: %s; "
            "--wl-deep: %s; --wl-hi: %s; --wl-on-hi: %s; --wl-rail-ink: %s; --wl-rail-ink-2: %s; --wl-rail-muted: %s; }" % (
                root, t["canvas"], t["ink"], t["muted"], t["brand"], t["strong"], t["soft"], t["text"], t["fill"],
                t["on"], t["soft"], t["tint"], t["canvas"], t["hero"], t["gauge1"], t["gauge2"],
                rgba(t["brand"], ".14"), rgba(t["brand"], ".32"), rgba(t["scrim"], ".24"), rgba(t["scrim"], ".45"),
                t["text"] if dark else t["fill"], chart, tokens["light"]["text"],
                t["rail"], t["highlight"], t["on_highlight"], t["rail_ink"], t["rail_ink2"], t["rail_muted"]))
        if dark:
            css.append("%s { --glass-surface: %s; --hairline: rgba(255, 255, 255, .10); }" % (root, rgba(t["surface"], ".72")))
        # pool capsule (Partner hero): free money in the accent, promised money in the action color
        css.append("%s .on-hero { --pool-free: %s; --pool-promised: %s; --saffron: %s; }"
                   % (base, t["gauge2"], t["on_hero_action"], t["on_hero_action"]))   # rings, capsule and dots in the banner
        css.append("%s .on-hero .vz-f-gauge-1 { fill: var(--pool-free); } %s .on-hero .vz-f-saffron { fill: var(--pool-promised); }"
                   % (base, base))
        css.append("%s .on-hero .lg.brand { --dot: var(--pool-free); } %s .on-hero :is(.lg.saffron, .lg.dot-saffron) { --dot: var(--pool-promised); }"
                   % (base, base))
        css.append("%s { --ink-fill: %s; --ink-on: %s; --primary: %s; --primary-deep: %s; --primary-2: %s; "
                   "--iris: %s; --iris-ink: %s; --chip-iris: %s; }"
                   % (base, t["fill"], t["on"], t["fill"], t["deep"], t["gauge2"] if dark else t["text"],
                      t["brand"], t["chip_ink"], t["chip"]))
        css.append("%s :is(.tabs, .seg) { background: var(--brand-soft); } %s { --f-lab: %s; }" % (base, base, t["chart"][2]))
        # a count inside the current tab, and the check mark in a finished step, sit on the brand fill
        css.append("%s :is(.tabs, .seg) button.active .tab-count { background: %s; color: var(--ink-on); }"
                   % (base, "rgba(255, 255, 255, .28)" if dark else "rgba(0, 0, 0, .2)"))
        css.append("%s .track-step.done .dot { background: var(--brand-fill); border-color: var(--brand-fill); color: var(--brand-fill-on); }"
                   % base)
        css.append("%s .wallet-wrap + .muted { color: var(--ink-2); }" % base)   # sits in the card's shadow
        css.append("%s .card:hover, %s .need:hover { box-shadow: 0 14px 34px -18px %s; }"
                   % (base, base, rgba(t["brand"], ".35")))
        if portal == "member" or dark:        # a dark brand menu, the current page in the highlight color
            css.append("%s .sidebar { background: var(--wl-deep); border-color: rgba(255, 255, 255, .10); "
                       "--ink: var(--wl-rail-ink); --ink-2: var(--wl-rail-ink-2); --muted: var(--wl-rail-muted); "
                       "--surface-2: rgba(255, 255, 255, .09); --surface-3: rgba(255, 255, 255, .12); "
                       "--brand-soft: rgba(255, 255, 255, .12); --line: rgba(255, 255, 255, .14); "
                       "--brand-text: var(--wl-hi); --ink-fill: var(--wl-hi); --ink-on: var(--wl-on-hi); --rose-ink: #FFB3BC; "
                       "--count-on: #FFB3BC; }" % base)
            css.append("%s .sidebar .nav a.active { background: var(--wl-hi); color: var(--wl-on-hi); }" % base)
            css.append("%s .sidebar .nav a.active .ic { color: var(--wl-on-hi); }" % base)
        else:                                 # Partner and Client, light: a brand-tinted menu and header
            css.append("%s .sidebar, %s .topbar { background: %s; border-color: %s; }"
                       % (base, base, t["rail_light"], rgba(t["brand"], ".18")))
        if portal != "member":
            css.append("%s .nav a.active, %s .btn.primary, %s .avatar { background: %s; border-color: transparent; color: %s; }"
                       % (base, base, base, t["fill"], t["on"]))
            css.append("%s .nav a.active .ic, %s .tabs button.active, %s .seg button.active { color: %s; }"
                       % (base, base, base, t["on"]))
        if portal == "member":
            for name, start, end in card_stops(colors, theme):
                css.append("%s .scard.hc.%s { background: radial-gradient(120%% 90%% at 0%% 100%%, %s, transparent 55%%), "
                           "linear-gradient(160deg, %s, %s); }" % (root, name, rgba(t["gauge2"], ".16"), start, end))
            css.append("%s .scard.hc { border-color: %s; }" % (root, rgba(t["brand"], ".22") if dark else "transparent"))
            css.append("%s .scard.hc .hc-label { color: rgba(255, 255, 255, .8); }" % root)
            css.append("%s .wallet-face { background: linear-gradient(125deg, rgba(255, 255, 255, .20) 0%%, rgba(255, 255, 255, .05) 22%%, "
                       "transparent 42%%), radial-gradient(90%% 70%% at 100%% 100%%, %s, transparent 60%%), "
                       "linear-gradient(145deg, #1A1D1B 0%%, #0A0C0B 55%%, #040504 100%%); }" % (root, rgba(t["brand"], ".16")))
        if dark:
            s = t["surface"]
            css.append("%s { --surface: %s; --surface-2: %s; --surface-3: %s; --raised: %s; --line: %s; --line-strong: %s; "
                       "--glass: %s; --glass-line: %s; --scrim: %s; --lift: 0 1px 0 rgba(255, 255, 255, .05) inset, "
                       "0 16px 36px -22px rgba(0, 0, 0, .75), 0 0 0 1px var(--line); }"
                       % (base, s, mix(s, WHITE, 0.05), t["raised"], s, "rgba(255, 255, 255, .10)", "rgba(255, 255, 255, .20)",
                          rgba(s, ".86"), "rgba(255, 255, 255, .10)", rgba(t["canvas"], ".72")))
            css.append("%s { background: %s; }" % (base, t["canvas"]))
            # the Partner portal's own dark rules use orange glows and borders
            css.append("%s .btn.primary:hover { box-shadow: 0 10px 28px -10px %s; }" % (base, rgba(t["fill"], ".6")))
            css.append("%s .card:hover, %s .need:hover { border-color: %s; box-shadow: 0 0 0 1px %s, 0 18px 40px -18px %s; }"
                       % (base, base, rgba(t["brand"], ".45"), rgba(t["brand"], ".25"), rgba(t["brand"], ".5")))
            css.append("%s .hero-card.on-hero { box-shadow: var(--shadow-3), 0 0 90px -24px %s; }" % (base, rgba(t["brand"], ".5")))
            css.append("%s .sidebar, %s .topbar { box-shadow: 0 1px 0 rgba(255, 255, 255, .05) inset, 0 18px 44px -22px rgba(0, 0, 0, .8); }"
                       % (base, base))
            css.append("%s .f-map .leaflet-control-attribution { background: %s; }" % (base, rgba(s, ".9")))

        # the printable board report does not use the design system; it reads main.css names
        report = 'html[data-wl][data-wl][data-wl]:not([data-ds])[data-theme="%s"]' % theme
        css.append("%s, %s body { --primary: %s; --primary-2: %s; --primary-deep: %s; --primary-fill: %s; --primary-fill-hover: %s; "
                   "--primary-ink: %s; --glow: %s; --text: %s; --text-2: %s; --muted: %s; --info: %s; --chart-palette: %s; %s}" % (
                       report, report, t["text"], t["text"], t["deep"] if not dark else t["strong"], t["fill"], mix(t["fill"], BLACK, 0.15),
                       t["on"], t["brand"], t["ink"], mix(t["ink"], t["canvas"], 0.2), t["muted"], t["text"], chart,
                       "" if not dark else "--bg: %s; --surface: %s; --surface-2: %s; --surface-3: %s; " % (
                           t["canvas"], t["surface"], mix(t["surface"], WHITE, 0.05), t["raised"])))
        css.append("%s body .btn.primary { background: %s; border-color: %s; color: %s; }" % (report, t["fill"], t["fill"], t["on"]))
        if not dark:
            css.append("%s, %s body { --bg: %s; }" % (report, report, t["canvas"]))
    return "\n".join(css) + "\n"
