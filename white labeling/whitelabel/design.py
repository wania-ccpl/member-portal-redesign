"""Optional design choices, set separately for the Partner, Client and Member portals of one partner.

"default" everywhere means the portal looks exactly as it was built.
"""
PORTALS = ("partner", "client", "member")
OPTIONS = {
    "layout": ("default", "top", "icons"),        # side menu, top menu, narrow icon menu
    "sidebar": ("default", "brand", "light"),     # menu background
    "corners": ("default", "soft", "square"),
    "font": ("default", "system", "serif"),
    "banner": ("default", "solid"),               # the large dashboard banner
    "lead": ("default", "secondary", "accent"),   # which logo color leads this portal
    "density": ("default", "compact"),
}
DEFAULT = {key: "default" for key in OPTIONS}


def clean(settings) -> dict:
    """Keep only known options and values; anything else becomes default."""
    settings = settings if isinstance(settings, dict) else {}
    return {k: settings[k] if settings.get(k) in allowed else "default" for k, allowed in OPTIONS.items()}


def lead_colors(colors: dict, lead: str) -> dict:
    if lead == "default":
        return colors
    return {**colors, "primary": colors[lead], lead: colors["primary"]}


def css(slug: str, settings: dict) -> str:
    s = clean(settings)
    h = 'html[data-wl][data-wl][data-wl][data-portal="%s"]' % slug
    t = h + "[data-theme]"
    out = []

    if s["corners"] != "default":
        r = (4, 8, 10, 12, 16, 12) if s["corners"] == "soft" else (0, 2, 3, 4, 4, 4)
        out.append("%s body { --r-xs: %dpx; --r-sm: %dpx; --r-md: %dpx; --r-lg: %dpx; --r-xl: %dpx; --r-pill: %dpx; "
                   "--radius: %dpx; --radius-sm: %dpx; }" % ((t,) + r + (r[3], r[2])))
    if s["font"] == "system":
        out.append('%s body { --font-body: "Segoe UI", system-ui, sans-serif; --font-display: "Segoe UI", system-ui, sans-serif; --font: var(--font-body); }' % t)
    if s["font"] == "serif":
        out.append('%s body { --font-display: Georgia, "Times New Roman", serif; }' % t)
        out.append('%s body :is(h1, h2, h3, h4, .g-value) { font-family: var(--font-display); }' % t)
    if s["density"] == "compact":
        out.append("%s body { font-size: 13px; }" % t)
        out.append("%s body .card-head { padding: 12px 16px 4px; }" % t)
        out.append("%s body .card-body { padding: 10px 16px 14px; }" % t)
        out.append("%s body .table td { padding: 7px 12px; }" % t)
        out.append("%s body .hero-card { padding: 20px; gap: 20px; }" % t)
        out.append("%s body .page-hero { padding-top: 18px; padding-bottom: 12px; }" % t)
    if s["banner"] == "solid":
        out.append("%s body .hero-card.on-hero { background: color-mix(in srgb, var(--brand-fill) 60%%, #05070a); box-shadow: none; }" % t)
        # dark mode's button color is bright, so the banner needs more black for white text
        out.append("%s body .hero-card.on-hero { background: color-mix(in srgb, var(--brand-fill) 34%%, #05070a); }" % (h + '[data-theme="dark"]'))
        out.append("%s body .hero-card.on-hero::before { display: none; }" % t)

    if s["sidebar"] != "default":
        out.append("%s body { --wl-ink: var(--ink); --wl-ink-2: var(--ink-2); --wl-muted: var(--muted); --wl-line: var(--line); }" % t)
    if s["sidebar"] == "light":
        out.append("%s body .sidebar { background: var(--surface); border-color: var(--wl-line); --ink: var(--wl-ink); --ink-2: var(--wl-ink-2); "
                   "--muted: var(--wl-muted); --surface-2: var(--brand-soft); --surface-3: var(--brand-soft); --line: var(--wl-line); "
                   "--brand-text: var(--wl-ink); }" % t)
        out.append("%s body .sidebar { --rose-ink: #B3243A; --count-on: #B3243A; }" % (h + '[data-theme="light"]'))
        out.append("%s body .sidebar { --rose-ink: #FF98A5; --count-on: #FF98A5; }" % (h + '[data-theme="dark"]'))
        out.append("%s body .sidebar .nav a.active { background: var(--brand-fill); color: var(--brand-fill-on); }" % t)
        out.append("%s body .sidebar .nav a.active .ic { color: var(--brand-fill-on); }" % t)
    if s["sidebar"] == "brand":           # the --wl-* menu colors come from colors.theme_css, contrast checked
        out.append("%s body .sidebar { background: var(--wl-deep, #141A22); border-color: rgba(255, 255, 255, .12); "
                   "--ink: var(--wl-rail-ink, #FFFFFF); --ink-2: var(--wl-rail-ink-2, rgba(255, 255, 255, .9)); "
                   "--muted: var(--wl-rail-muted, rgba(255, 255, 255, .78)); --surface-2: rgba(255, 255, 255, .09); "
                   "--surface-3: rgba(255, 255, 255, .14); --brand-soft: rgba(255, 255, 255, .12); --brand-text: var(--wl-hi, #FFFFFF); "
                   "--ink-fill: var(--wl-hi, #FFFFFF); --ink-on: var(--wl-on-hi, #141A22); "
                   "--line: rgba(255, 255, 255, .14); --rose-ink: #FFB3BC; --count-on: #FFB3BC; }" % t)
        out.append("%s body .sidebar .nav a.active { background: var(--wl-hi, #FFFFFF); color: var(--wl-on-hi, #141A22); }" % t)
        out.append("%s body .sidebar .nav a.active .ic { color: var(--wl-on-hi, #141A22); }" % t)

    if s["layout"] == "top":          # wide screens only; phones keep the bottom tab bar
        b = t + " body"
        out.append("@media (min-width: 961px) {")
        out.append("%s .app { display: block; }" % b)
        out.append("%s .sidebar { position: relative; inset: auto; width: auto; height: auto; min-height: 60px; margin: 12px; display: flex; flex-direction: row; align-items: center; gap: 12px; padding: 8px 14px; overflow: visible; }" % b)
        out.append("%s .sidebar .brand { flex: none; width: auto; padding: 0; }" % b)
        out.append("%s .sidebar :is(.side-org, .nav-group, .rail-toggle) { display: none; }" % b)
        out.append("%s .sidebar .nav { flex: 1; min-width: 0; display: flex; flex-direction: row; flex-wrap: wrap; align-items: center; gap: 4px; margin: 0; padding: 0; overflow: visible; }" % b)
        out.append("%s .sidebar .nav a { flex: none; width: auto; height: 36px; margin: 0; padding: 0 12px; gap: 8px; white-space: nowrap; }" % b)
        out.append("%s .sidebar .nav .nav-label { display: inline; }" % b)
        out.append("%s .sidebar .side-foot { flex: none; width: auto; margin: 0; padding: 0; border: 0; }" % b)
        out.append("%s .sidebar .side-links { display: flex; flex-direction: row; gap: 2px; }" % b)
        out.append("%s .sidebar .side-links button { justify-content: center; width: 36px; height: 36px; margin: 0; padding: 0; }" % b)
        out.append("%s .sidebar .side-links .nav-label { display: none; }" % b)
        out.append("%s .main { margin-left: 0; padding-top: 0; }" % b)
        out.append("%s .topbar { margin-top: 0; top: 12px; }" % b)
        out.append("}")
    if s["layout"] == "icons":
        b = t + " body"
        out.append("@media (min-width: 961px) {")
        out.append("%s { --sidebar-w: 76px; }" % b)
        out.append("%s.rail-open { --sidebar-w: 76px; }" % b)
        out.append("%s .sidebar :is(.brand-text, .side-org, .nav-group, .nav-label, .rail-toggle, .count) { display: none; }" % b)
        out.append("%s .sidebar .brand { justify-content: center; padding: 0 0 14px; }" % b)
        out.append("%s .sidebar .nav { padding: 4px 12px; align-items: center; }" % b)
        out.append("%s .sidebar :is(.nav a, .side-links button) { justify-content: center; width: 46px; height: 42px; margin: 0 auto; padding: 0; }" % b)
        out.append("%s .sidebar .side-foot { padding: 8px 0 0; }" % b)
        out.append("}")
    return "\n".join(out) + ("\n" if out else "")
