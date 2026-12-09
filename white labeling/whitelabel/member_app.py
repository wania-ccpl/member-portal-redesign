"""The partner's look for the Member Portal: the React app in member-portal-redesign, served at /member/.

The Partner and Client portals share one design system and are themed by colors.theme_css. The Member Portal is its
own app with its own color variables (src/styles: refresh.css for phones and tablets, palette.css for laptops), so its
look is built here, from the same contrast-checked brand tokens (colors.build_tokens) and with the same rules:

  - every text color is checked against what it sits on (4.5:1, icons and large text 3:1)
  - success, warning and danger keep their colors; "info" follows the brand, as it already does in the app
  - the approved design's menu, banner, corners and font apply too (design.py names them)

The rules only replace variables and a few fixed colors left in the app's sheets; the app itself is not edited.
They are written for html[data-wl], which the white-label server's /wl/context.js sets, so they out-rank the app's
own :root rules in both themes and at every width.
"""
import colors as palette
import design
from colors import BLACK, WHITE, contrast, luminance, mix, readable, rgba

ROOT = 'html[data-wl][data-wl][data-theme="%s"]'
LAPTOP = "@media screen"                     # the app now has one palette for every width, so these apply everywhere
PHONE = "@media (max-width: 1023px)"


def on(color: str, dark: str = "#101418") -> str:
    """White or near-black text, whichever reads better on color."""
    return WHITE if contrast(WHITE, color) >= contrast(dark, color) else dark


def darker(a: str, b: str) -> str:
    return a if luminance(a) < luminance(b) else b


def tokens(colors: dict) -> dict:
    """The Member Portal's colors, light and dark, from a look's colors (primary, action, secondary, accent)."""
    t = palette.build_tokens(colors)
    L, D = t["light"], t["dark"]
    p, act, a = colors["primary"], colors.get("action") or colors["primary"], colors["accent"]

    # ---- light ----
    # buttons, links, the current page: white text, with headroom for the 86% white the app sets on filled tiles
    fill = readable(L["fill"], WHITE, 5.8, BLACK)
    base = readable(p, WHITE, 5.0, BLACK)
    hero = readable(mix(base, BLACK, 0.3), WHITE, 7.0, BLACK)  # banners and page headers, white text on them
    page, ink = L["canvas"], L["ink"]
    tint = mix(fill, WHITE, 0.88)                             # icon tiles, info pills, the current menu item
    surface3 = mix(page, ink, 0.06)
    text2 = readable(L["muted"], darker(tint, surface3), 4.8, BLACK)
    # bars, rings, dots and icons (the app's --cc-teal); the app also writes small text in it, so 4.5:1
    marks = readable(mix(p, WHITE, 0.08), mix(tint, WHITE, 0.5), 4.6, BLACK)
    hero2 = mix(hero, fill, 0.2)
    lightest = hero2 if luminance(hero2) > luminance(fill) else fill   # soft banner text also sits on filled tiles
    light = {
        "fill": fill, "hover": mix(fill, BLACK, 0.14), "active": mix(fill, BLACK, 0.26), "on": WHITE,
        "hero": hero, "hero2": hero2, "hero_soft": readable(mix(fill, WHITE, 0.82), mix(lightest, WHITE, 0.1), 4.8, WHITE),
        "hero_end": readable(a, WHITE, 4.6, BLACK) if colors.get("blend") else hero,
        "tint": tint, "tint_hover": mix(tint, fill, 0.07), "tint_line": mix(fill, WHITE, 0.74),
        "ink_brand": readable(fill, mix(tint, BLACK, 0.04), 4.8, BLACK),
        "marks": marks, "on_marks": on(marks), "accent": readable(a, WHITE, 3.0, BLACK),
        "split4": mix(p, WHITE, 0.55), "seg_ink": readable(tint, fill, 4.6, WHITE),
        "page": page, "bg": mix(page, ink, 0.025), "card": WHITE, "surface2": mix(page, WHITE, 0.5), "surface3": surface3,
        "line": mix(page, ink, 0.1), "hair": mix(page, ink, 0.06), "field_line": mix(page, ink, 0.2),
        "ink": ink, "body": readable(mix(ink, page, 0.18), surface3, 9.0, BLACK), "mute": text2,
        "subtle": mix(text2, page, 0.3), "scrim": rgba(L["scrim"], ".45"),
        "rail": L["deep"], "rail_hi": L["highlight"], "rail_on_hi": L["on_highlight"],
        "rail_ink": L["rail_ink"], "rail_muted": L["rail_muted"], "rail_light": L["rail_light"],
        "stripe": stripe(colors), "rule": readable(act, WHITE, 4.6, BLACK),
        "tiles": fill, "on_tiles": WHITE, "tiles_hover": mix(fill, BLACK, 0.14),
    }

    # ---- dark ----
    bright = D["fill"]                                        # light brand on dark pages, dark text on it
    surface, raised = D["surface"], D["raised"]
    tint_d = mix(surface, bright, 0.24)
    button_d = readable(mix(bright, BLACK, 0.12), WHITE, 4.6, BLACK)   # laptop buttons keep white text in dark too
    hero_d = readable(mix(base, BLACK, 0.45), WHITE, 9.0, BLACK)
    marks_d = readable(bright, raised, 4.6, WHITE)
    phone_hero = mix(p, BLACK, 0.84)
    dark = {
        "fill": bright, "hover": mix(bright, WHITE, 0.14), "active": mix(bright, BLACK, 0.12), "on": D["on"],
        "button": button_d, "button_hover": mix(button_d, BLACK, 0.18),
        "hero": hero_d, "hero2": mix(hero_d, bright, 0.2),
        "hero_soft": readable(mix(bright, WHITE, 0.55), mix(mix(hero_d, bright, 0.2), WHITE, 0.1), 4.8, WHITE),
        "hero_end": readable(mix(a, BLACK, 0.3), WHITE, 4.6, BLACK) if colors.get("blend") else hero_d,
        "phone_hero": phone_hero,
        "tint": tint_d, "tint_hover": rgba(bright, ".2"), "tint_line": rgba(bright, ".34"), "soft": rgba(bright, ".13"),
        "ink_brand": readable(mix(bright, WHITE, 0.35), tint_d, 4.8, WHITE),
        "marks": marks_d, "on_marks": on(marks_d), "accent": readable(a, D["canvas"], 4.0, WHITE),
        "split2": mix(bright, WHITE, 0.6), "split4": mix(bright, BLACK, 0.35),
        "page": D["canvas"], "bg": D["canvas"], "card": surface, "raised": raised, "surface2": mix(surface, WHITE, 0.04),
        "surface3": mix(surface, WHITE, 0.08), "line": mix(surface, WHITE, 0.1), "hair": mix(surface, WHITE, 0.05),
        "field": mix(D["canvas"], BLACK, 0.2), "field_line": mix(surface, WHITE, 0.17),
        "ink": D["ink"], "body": mix(D["ink"], surface, 0.18), "mute": readable(D["muted"], raised, 4.8, WHITE),
        "subtle": mix(D["muted"], surface, 0.35), "scrim": rgba(mix(p, BLACK, 0.95), ".72"),
        "rail": D["deep"], "rail_hi": D["highlight"], "rail_on_hi": D["on_highlight"],
        "rail_ink": D["rail_ink"], "rail_muted": D["rail_muted"], "rail_light": mix(surface, bright, 0.1),
        "stripe": light["stripe"], "rule": light["rule"],                # the health card is white in both themes
        "tiles": marks_d, "on_tiles": on(marks_d), "tiles_hover": mix(marks_d, WHITE, 0.14),
    }
    dark["seg_ink"] = readable(mix(button_d, WHITE, 0.78), button_d, 4.6, WHITE)   # idle labels on the laptop tabs
    return {"light": light, "dark": dark}


def stripe(colors: dict) -> list[str]:
    """The colored edge of the printed health card: the logo's colors in place of Crescent Care's red, green and blue."""
    found = [colors["primary"], colors.get("action") or colors["secondary"], colors["accent"]]
    return [readable(c, WHITE, 1.6, BLACK) for c in found]


def palette_vars(theme: str, k: dict) -> str:
    """palette.css, at every width: its own names first, then the ones it maps onto them, as it does."""
    dark = theme == "dark"
    p = k["button"] if dark else k["fill"]
    v = {
        "--p": p, "--p-dark": k["hero"], "--hero": k["hero"], "--hero-2": k["hero2"], "--hero-ink": k["hero_soft"], "--p-tint": k["tint"], "--p-ink": k["ink_brand"],
        "--p-ink-deep": k["ink_brand"] if dark else k["hero"],
        "--page": k["page"], "--card": k["card"], "--text": k["ink"], "--text-2": k["mute"], "--border": k["line"],
        "--raised": k.get("raised", "var(--card)"), "--paper": k.get("raised", WHITE),
        "--lock-bg": k.get("raised", "var(--page)"), "--seg-ink": k["seg_ink"],
        "--seg-on": "var(--p)" if dark else WHITE, "--seg-on-ink": WHITE if dark else k["hero"], "--scrim": k["scrim"],
        # the names palette.css maps onto its own (same mapping, so the phone values above do not leak in)
        # dark: brand text and fills use the light brand ink with dark text on it (buttons keep --p, white text)
        "--cc-teal": "var(--p-ink)" if dark else "var(--p)", "--brand": "var(--p-ink)" if dark else "var(--p)",
        "--brand-hover": k["hover"] if dark else "var(--p-dark)", "--brand-active": k["hover"] if dark else "var(--p-dark)",
        "--brand-soft": "var(--p-tint)", "--brand-soft-hover": "var(--p-tint)", "--brand-soft-line": "var(--p-tint)",
        "--brand-ink": "var(--p-ink)", "--brand-deep": "var(--p-dark)", "--on-brand": on(k["ink_brand"]) if dark else WHITE,
        "--field-focus": "var(--p-ink)" if dark else "var(--p)",
        "--bg": "var(--page)", "--surface": "var(--card)", "--surface-2": "var(--raised)" if dark else "var(--page)",
        "--surface-3": "var(--border)", "--line": "var(--border)", "--hair": "var(--border)", "--field": "var(--card)",
        "--field-line": "var(--border)", "--ink": "var(--text)", "--body": "var(--text)", "--mute": "var(--text-2)",
        "--subtle": "var(--text-2)", "--info": "var(--p-ink)" if dark else "var(--p)", "--info-soft": "var(--p-tint)",
        "--info-line": "var(--p-tint)", "--info-ink": "var(--p-ink)" if dark else "var(--p-dark)",
        "--split-2": "var(--p-dark)", "--split-4": "var(--p-tint)", "--split-6": "var(--border)",
        "--nv-navy": "var(--hero)", "--nv-navy-2": "var(--hero-2)", "--nv-soft": "var(--hero-ink)",
        "--hero-bg": "var(--hero)", "--brand-band": "var(--hero)", "--tricolour": "var(--p)",
        "--frame": "var(--card)", "--frame-2": "var(--p-tint)", "--glass-line": "var(--border)",
        # the light theme's flush side menu in the brand's deep color; the map's IPD pins follow the brand in both themes
        "--nav": k["rail"], "--nav-hover": mix(k["rail"], WHITE, 0.09), "--nav-active": mix(k["rail"], WHITE, 0.17),
        "--nav-raised": mix(k["rail"], WHITE, 0.06), "--nav-line": mix(k["rail"], WHITE, 0.12),
        "--nav-ink": k["rail_ink"], "--nav-ink-2": k["rail_muted"],
        "--map-ipd": "var(--p)", "--map-ipd-deep": "var(--p-dark)", "--all-fill": "var(--nav, var(--text))" if not dark else "var(--text)",
    }
    return "; ".join("%s: %s" % kv for kv in v.items())


def fixed_colors(theme: str, k: dict) -> list[str]:
    """Colors the app's sheets write directly instead of through a variable (they would stay sage or indigo)."""
    r = ROOT % theme
    dark = theme == "dark"
    out = [
        # the banner's rings, gauges and meter
        "%s .nv-rings i:nth-child(1), %s .nv-rings i:nth-child(2), %s .nv-rings i:nth-child(3) { border-color: %s; }"
        % (r, r, r, k["hero_soft"]),
        "%s .g1 { stroke: %s; } %s .g2 { stroke: %s; } %s .g3 { stroke: %s; }"
        % (r, k["hero_soft"], r, mix(k["hero_soft"], WHITE, 0.4), r, k["marks"]),
        "%s .nv-meter-bar i { background: %s; }" % (r, k["hero_soft"]),
        # phones: avatars, pills and the middle tab filled with the marks color; their text follows it
        "%s { %s :is(.m-pill-act, .acct-avatar, .sidebar .s-me .user-avatar, .sidebar .s-foot .seg button[aria-pressed=\"true\"]) "
        "{ background: %s; color: %s; } %s .m-tab-mid { background: %s !important; color: %s !important; box-shadow: 0 10px 22px -10px %s !important; } "
        "%s .m-seg button:not([aria-pressed=\"true\"]) { color: %s; } }"
        % (PHONE, r, k["marks"], k["on_marks"], r, k["marks"], k["on_marks"], rgba(k["marks"], ".75"), r, k["hero_soft"]),
        # the phone tab bar's current page: the brand ink (--p is the button fill, too dark for text in the dark theme)
        "%s .tb-item.on { color: %s !important; }" % (r, k["ink_brand"]),
        # the side menu takes its text from the page's text colours, which are dark: inside it they follow the menu colours
        "%s .sidebar { --ink: var(--nav-ink); --body: var(--nav-ink); --mute: var(--nav-ink-2); --hero-line: var(--nav-line); }" % r,
        # the help box keeps the page's dark text: it is a white card inside the menu
        "%s .sidebar .s-help { --ink: %s; --body: %s; --mute: %s; }" % (r, k["ink"], k["ink"], k["mute"]) if not dark else "",
        # the call-to-action tiles on Home (New claim)
        "%s :is(.nv-tile.nv-blue, .new-claim-card) { background: %s; color: %s; }" % (r, k["tiles"], k["on_tiles"]),
        "%s :is(.nv-blue, .new-claim-card) .nv-s { color: %s; }" % (r, rgba(k["on_tiles"], ".86")),
        "%s :is(.nv-blue, .new-claim-card) .nv-ico { background: %s; color: %s; }" % (r, rgba(k["on_tiles"], ".16"), k["on_tiles"]),
        "%s :is(a.nv-tile.nv-blue, .new-claim-card):hover { background: %s; color: %s; }" % (r, k["tiles_hover"], k["on_tiles"]),
        # the printed health card: the logo's colors on its edge, the partner's color for its rules and headings
        "%s .m-stripe { background: linear-gradient(%s 0 33.3%%, %s 0 66.6%%, %s 0); }" % ((r,) + tuple(k["stripe"])),
        "%s :is(.m-oc-head, .m-oc-fam th) { border-bottom-color: %s; } %s .m-oc-tag { color: %s; }" % (r, k["rule"], r, k["rule"]),
        # the profile's initials and the brand chips: text that reads on the brand color of this theme
        "%s .pf-av { color: var(--on-brand); }" % r,
        "%s .h-chip:not(.book) { color: %s; }" % (r, k["ink_brand"]),
        # "Open card" sits in the health card's shadow on phone Home
        "%s .nv-cardmeta a { color: %s; }" % (r, k["active"] if not dark else k["ink_brand"]),
        # the selected policy pill: its second line at full strength (78% of the text color fell under 4.5:1)
        "%s .pol-pills button[aria-pressed=\"true\"] small { opacity: 1; }" % r,
        "%s .m-band::after, %s .m-ph::after { border-color: %s; }" % (r, r, rgba(k["hero_soft"], ".13")),
        "%s ::selection { background: %s; }" % (r, k["tint_line"]),
        # illustrations
        "%s .art { --il-bg: %s; --il-l: %s; --il-a: %s; --il-c: %s; }"
        % (r, k["soft"] if dark else k["tint"], k["hero"], k["marks"], k["tint_line"]),
    ]
    if not dark:
        out.append("%s .m-seg button[aria-pressed=\"true\"] { color: %s; }" % (r, k["hero"]))
        out.append("%s :is(.m-band, .m-ph) { box-shadow: 0 12px 26px -20px %s; }" % (r, rgba(k["hero"], ".9")))
    out.append("%s { %s .ga-slide .art { --il-c: %s; } %s .ga-eyebrow { color: %s !important; } %s .dr-hero p { color: %s; } }"
               % (LAPTOP, r, k["tint"], r, k["hero_soft"], r, k["hero_soft"]))
    # laptop Utilization: its banner, rings and renewal pill were fixed indigo
    out.append("%s { %s .uzd { --uzd-deep: %s; } %s :is(.uzd-hero .uzd-eyebrow, .uzd-big span:last-child, .uzd-hero .uzd-say, .uzd-renew span) "
               "{ color: %s; } %s .uzd-renew { background: %s; color: %s; } %s .uzd-ring rect { fill: %s; } "
               "%s .uzd-ring rect.is-lit { fill: %s; } %s .uzd-ring-sub { fill: %s; } }"
               % (LAPTOP, r, k["hero"], r, k["hero_soft"], r, mix(k["hero"], WHITE, 0.16), WHITE, r, mix(k["hero"], WHITE, 0.2),
                  r, k["hero_soft"], r, k["hero_soft"]))
    return out


def menu(theme: str, k: dict, style: str) -> list[str]:
    """The laptop side menu: as built (a card in the page colors), deep brand color, or a light brand tint."""
    if style not in ("brand", "light") or (style == "brand" and theme == "light"):   # light + deep is the app's own menu now
        return []
    r = ROOT % theme
    s = r + " .sidebar"
    if style == "brand":
        rules = [
            "%s, %s .s-foot { background: %s !important; box-shadow: none !important; }" % (s, s, k["rail"]),
            "%s { color: %s; }" % (s, k["rail_ink"]),
            "%s :is(.s-head b, .s-head small, .s-head span, .s-nav a, .s-install) { color: %s !important; }" % (s, k["rail_ink"]),
            "%s :is(.s-sec-title, .s-nav svg, .s-lock, .s-foot, .s-foot .muted) { color: %s !important; }" % (s, k["rail_muted"]),
            "%s .s-nav a:hover { background: rgba(255, 255, 255, .08) !important; color: %s !important; }" % (s, k["rail_ink"]),
            "%s .s-nav a:hover svg { color: %s !important; }" % (s, k["rail_ink"]),
            "%s .s-nav a.active, %s .s-nav a.active svg { color: %s !important; }" % (s, s, k["rail_on_hi"]),
            "%s .s-active-bg { background: %s !important; }" % (r, k["rail_hi"]),
            "%s .s-foot { border-top-color: rgba(255, 255, 255, .12) !important; }" % s,
            "%s :is(.s-divider, .bm-div) { background: rgba(255, 255, 255, .22) !important; }" % s,
            "%s .s-head img { box-shadow: 0 0 0 1px rgba(255, 255, 255, .16); }" % s,
            "%s .s-help { background: rgba(255, 255, 255, .06) !important; border-color: rgba(255, 255, 255, .12) !important; }" % s,
            "%s .s-help-h { color: %s !important; }" % (s, k["rail_muted"]),
            "%s .s-help-call { background: rgba(255, 255, 255, .1) !important; border-color: transparent !important; }" % s,
            "%s :is(.s-help-call b, .s-help-call small) { color: %s !important; }" % (s, k["rail_ink"]),
            "%s .s-help-call svg { color: %s !important; }" % (s, k["rail_hi"]),
            # Sign out keeps its warning red, a light one that reads on the deep menu
            "%s .s-foot .btn-secondary { background: transparent !important; border-color: rgba(255, 255, 255, .22) !important; "
            "color: #FFB3BC !important; }" % s,
        ]
    else:
        rules = [
            # a light menu in the light theme: the menu colors become the page's, and the current item the brand fill
            "%s { --nav: %s; --nav-hover: %s; --nav-active: %s; --nav-raised: %s; --nav-line: %s; --nav-ink: %s; --nav-ink-2: %s; }"
            % (r, k["rail_light"], k["tint"], k["fill"], k["card"], k["line"], k["ink"], k["mute"]) if theme == "light" else "",
            "%s, %s .s-foot { background: %s !important; }" % (s, s, k["rail_light"]),
            "%s .s-nav a:hover { background: var(--card) !important; }" % s,
            "%s .s-nav a.active, %s .s-nav a.active svg { color: %s !important; }"
            % (s, s, WHITE if theme == "light" else k["on"]),
            "%s .s-active-bg { background: %s !important; }" % (r, k["fill"]),
            "%s .s-help { background: var(--card) !important; }" % s,
        ]
    return ["%s {" % LAPTOP] + ["  " + x for x in rules if x] + ["}"]


def design_css(settings: dict, k_by_theme: dict) -> list[str]:
    s = design.clean(settings)
    out = []
    for theme, k in k_by_theme.items():
        out += menu(theme, k, s["sidebar"])
        r = ROOT % theme
        if k["hero_end"] != k["hero"]:              # a banner that blends the base into the accent
            gradient = "linear-gradient(135deg, %s 0%%, %s 100%%)" % (k.get("phone_hero", k["hero"]) if theme == "dark" else k["hero"], k["hero_end"])
            out.append("%s { --hero-bg: %s; }" % (r, gradient))
            out.append("%s { %s { --hero-bg: linear-gradient(135deg, %s 0%%, %s 100%%); } }" % (LAPTOP, r, k["hero"], k["hero_end"]))
        elif s["banner"] == "solid":                # one deeper flat color
            out.append("%s { %s { --hero-bg: %s; } }" % (LAPTOP, r, mix(k["hero"], BLACK, 0.2)))
    r = 'html[data-wl][data-wl][data-theme]'
    if s["corners"] != "default":
        card, tile, ctl, menu_r = (12, 10, 8, 16) if s["corners"] == "soft" else (4, 3, 3, 4)
        out.append("%s { --r-card: %dpx; --r-tile: %dpx; --r-ctl: %dpx; }" % (r, card, tile, ctl))
        out.append("%s { %s .sidebar { border-radius: %dpx !important; } %s .sidebar .s-foot { border-radius: 0 0 %dpx %dpx !important; } }"
                   % (LAPTOP, r, menu_r, r, menu_r, menu_r))
    if s["font"] == "system":
        out.append('%s { --font-ui: "Segoe UI", system-ui, -apple-system, sans-serif; --font-display: var(--font-ui); }' % r)
        out.append("%s body, %s #app { font-family: var(--font-ui); }" % (r, r))
    if s["font"] == "serif":
        out.append('%s { --font-display: Georgia, "Times New Roman", serif; }' % r)
        out.append("%s #app :is(h1, h2, h3) { font-family: var(--font-display); }" % r)
    return out


def css(colors: dict | None, settings: dict | None = None) -> str:
    """The style sheet for one approved look. No colors (no look approved, or Default): nothing changes."""
    if not colors:
        return ""
    k = tokens(colors)
    out = []
    for theme in ("light", "dark"):
        r = ROOT % theme
        out.append("%s { color-scheme: %s; %s; }" % (r, theme, palette_vars(theme, k[theme])))
        out += fixed_colors(theme, k[theme])
    out = [x for x in out if x]
    out += design_css(settings or {}, k)
    return "\n".join(out) + "\n"


def theme_color(colors: dict | None) -> str | None:
    """The browser bar color (meta theme-color): the light banner color."""
    return tokens(colors)["light"]["hero"] if colors else None
