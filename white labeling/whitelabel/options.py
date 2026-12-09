"""Three ready-made looks per portal, built from one logo.

A colorful logo gives three palettes. A black-and-white logo gives only "Default" (the original portal
colors), and "Default" is never offered for a colorful logo.
"""
import colorsys

import colors as palette
import member_app

PORTALS = ("partner", "client", "member")


def rotate(color: str, degrees: float) -> str:
    """A neighbouring hue of the same color, kept saturated and dark enough to lead a theme."""
    r, g, b = (v / 255 for v in palette.rgb(color))
    h, l, s = colorsys.rgb_to_hls(r, g, b)
    r, g, b = colorsys.hls_to_rgb((h + degrees / 360) % 1, min(max(l, 0.28), 0.45), max(s, 0.55))
    return palette.to_hex((r * 255, g * 255, b * 255))


def can_lead(color: str, others: list[str]) -> bool:
    return (palette.saturation(color) > 0.45 and 0.02 < palette.luminance(color) < 0.55
            and all(palette.distance(color, other) > 90 for other in others))


def build(base: dict | None) -> list[dict]:
    """base is the partner's stored palette: {"colors": {...}, "mono": bool}."""
    if not base:
        return []
    if base["mono"]:
        return [{"n": 0, "name": "Default", "description": "The original portal colors, because this logo is black and white.",
                 "default": True, "colors": None, "design": {}}]
    c = base["colors"]
    logo = list(dict.fromkeys(c[k] for k in ("primary", "secondary", "accent")))
    leaders, lights = [], []                  # colors strong enough for a menu or a button, and the rest
    for color in logo:
        (leaders if can_lead(color, leaders) else lights).append(color)
    first = leaders[0] if leaders else c["primary"]
    second = leaders[1] if len(leaders) > 1 else rotate(first, -40)
    real_third = len(leaders) > 2
    third = leaders[2] if real_third else lights[0] if lights else rotate(first, 45)   # light colors become the accent
    # Fresh: with a third strong logo color it goes on buttons; with two the pair swaps roles
    fresh = ({"primary": first, "action": third, "secondary": second, "accent": second} if real_third
             else {"primary": first, "action": first, "secondary": second, "accent": second})
    # every look uses all the logo's colors, in a different role: base (menu, hero), action (buttons), accent
    looks = [
        ("Signature", "Main logo color as the base, the second color on buttons.",
         {"primary": first, "action": second, "secondary": second, "accent": third}, {}),
        ("Bold", "Second logo color as the base, the main color on buttons, with a deep colored menu.",
         {"primary": second, "action": first, "secondary": first, "accent": third}, {"sidebar": "brand"}),
        ("Fresh", "Light menu, a banner that blends the logo colors, a third combination on buttons.",
         {**fresh, "blend": True}, {"sidebar": "light"}),
    ]
    leading = [first, second] + ([third] if real_third else [])
    for batch in range(2, min(int(base.get("batches", 1)), MAX_BATCHES) + 1):   # "Refresh: 3 more designs"
        for slot in range(3):
            looks.append(extra_look((batch - 2) * 3 + slot, leading, third))
    out = []
    for i, (name, text, colors, design) in enumerate(looks, start=1):
        colors = dict(colors)
        custom = (base.get("custom") or {}).get(str(i)) or {}
        if "action" in custom and colors.get("secondary") == colors.get("action"):
            colors["secondary"] = custom["action"]          # the second chart color follows the buttons
        colors.update(custom)
        out.append({"n": i, "name": name, "description": text + (" Colors adjusted." if custom else ""),
                    "default": False, "colors": colors, "design": design})
    return out


MAX_BATCHES = 10
TONES = (("", 0.0), ("Deeper", 0.22), ("Lighter", -0.14))
LAYOUTS = (({"sidebar": "brand", "banner": "solid"}, "deep colored menu, solid banner"),
           ({"sidebar": "light", "corners": "soft"}, "light menu, soft corners"),
           ({"corners": "square"}, "original menu, square corners"),
           ({"sidebar": "brand", "corners": "soft"}, "deep colored menu, soft corners"),
           ({"sidebar": "light", "banner": "solid"}, "light menu, solid banner"),
           ({}, "original menu"))
NAMES = ("Contrast", "Duo", "Calm", "Vivid", "Soft", "Deep", "Crisp", "Warm", "Night")


def extra_look(k: int, leading: list[str], third: str):
    """Design number k after the first three: a new pairing of the logo colors, tone and layout."""
    pairs = [(x, y) for x in leading for y in leading if x != y]
    base_color, action = pairs[k % len(pairs)]
    accent = next((c for c in leading + [third] if c not in (base_color, action)), third)
    tone_name, amount = TONES[(k // len(pairs)) % len(TONES)]
    if amount:
        base_color = palette.mix(base_color, palette.BLACK if amount > 0 else palette.WHITE, abs(amount))
    design, layout = LAYOUTS[k % len(LAYOUTS)]
    blend = k % 2 == 0
    text = "%s base, %s buttons, %s%s." % (base_color, action, layout, ", blended banner" if blend else "")
    return ("%s%s" % (NAMES[k % len(NAMES)], " " + tone_name.lower() if tone_name else ""), text,
            {"primary": base_color, "action": action, "secondary": action, "accent": accent, "blend": blend}, design)


def find(base, number):
    return next((o for o in build(base) if o["n"] == number), None)


def mockup(option: dict, portal: str) -> dict | None:
    """Colors for the small preview card on the admin page."""
    if option["default"]:
        return None
    t = palette.build_tokens(option["colors"])["light"]
    style = option["design"].get("sidebar", "default")
    dark = style == "brand"
    if portal == "member":       # the Member Portal (React), as member_app.css paints it: a white menu card by default
        m = member_app.tokens(option["colors"])["light"]
        rail = m["rail"] if dark else m["rail_light"] if style == "light" else "#FFFFFF"
        active = m["rail_hi"] if dark else m["fill"] if style == "light" else m["tint"]
        hero = "linear-gradient(135deg, %s, %s)" % (m["hero"], m["hero_end"])
        return {"rail": rail, "line": "rgba(255,255,255,.28)" if dark else "rgba(20,26,34,.14)", "active": active,
                "canvas": m["page"], "hero": hero, "fill": m["fill"], "soft": m["tint"], "swatches": swatches(option)}
    rail = t["deep"] if dark else "#FFFFFF" if style == "light" else t["rail_light"]   # as colors.theme_css paints it
    return {"rail": rail, "line": "rgba(255,255,255,.28)" if dark else "rgba(20,26,34,.14)",
            "active": t["highlight"] if dark else t["fill"], "canvas": t["canvas"], "hero": t["hero"],
            "fill": t["fill"], "soft": t["soft"], "swatches": swatches(option)}


def swatches(option: dict) -> list[dict]:
    return [{"role": k, "label": label, "color": option["colors"].get(k) or option["colors"]["primary"]}
            for k, label in (("primary", "Base"), ("action", "Buttons"), ("accent", "Accent"))]

