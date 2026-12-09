# Crescent Care Portals: HTML frontend

**White-label app:** to run these portals with sign-in, partner logos and colors, see [whitelabel/README.md](whitelabel/README.md). The rest of this page describes the static portals on their own. In the white-label app the Member Portal is the React app in `member-portal-redesign`, not the static `member/` pages below; the Partner and Client (HR) portals are these static pages.

Four portals built from *Portals: Functional Overview*. They use plain HTML, CSS and vanilla JavaScript. There is no framework, no build step and no internet dependency (charts are drawn with a small built-in SVG library).

## Run it

Pages load shared scripts, so serve the folder rather than double-clicking files:

```powershell
python -m http.server 5500
```

Then open http://localhost:5500. VS Code's *Live Server* extension also works.

## Demo sign-ins

| Portal | Sign in | Notes |
|---|---|---|
| Member | `ahmed.raza` / `demo123` | 3 policies, 5 dependents |
| HR (Client) | `NTX001` / `hr.admin` / `demo123` | Same sign-in page as Member (HR tab, `?as=hr`) |
| Provider | `greenview.desk` / `demo123` | Greenview Medical Centre |
| Partner | `admin@alphagen.example` (admin) · `reviewer@` / `reviewer2@` (reviewers) · `viewer@` · `disabled@` | Portal admin: `admin@crescentcare.example` |

Partner actions are saved in `localStorage`. Use **Account menu → Reset demo data** to start over.

## Feature highlights (demo pack)

| Where | Feature | File |
|---|---|---|
| Member | Digital wallet card: flips over to a QR code, full-screen "Show at hospital", save as an image, share, install | `member/card.html` |
| Member | Claim tracker (Submitted → Documents checked → Approved → Paid) with expected payout date | `member/claims.html`, `Member.track()` |
| Member | Snap a receipt: photo → amount, date and hospital filled in (simulated text recognition) | `member/claims.html` |
| Member | Find a hospital: Leaflet map (OpenStreetMap tiles, needs internet; the list works offline), cashless / open now / specialty filters, distance, call and directions | `member/hospitals.html` |
| Member | Family hub: cover-left rings per person, per-policy breakdown, reminders | `member/family.html` |
| Member | Smart alerts (bell) and "For you" nudges | `Member.alerts()` |
| Member | Urdu (right-to-left) / English switch (Member portal only) | `core.js` (`UR` dictionary) |
| Member | "Ask Crescent" AI assistant: answers from the member's own policy, with voice input | `assets/js/assistant.js` |
| Member | Doctor Online: doctor list, slot booking, mock video call (camera optional) | `member/doctor.html` |
| All | Dark mode, installable app (PWA, works offline) | `core.js`, `sw.js`, `manifest.webmanifest` |
| HR | AI monthly summary in plain English + one-click board report (print / save as PDF) | `hr/dashboard.html`, `hr/board-report.html`, `HR.insights()` |
| Provider | Scan the member's QR card → instant eligibility; time-saved counter | `Provider.scanCard()`, `provider/dashboard.html` |
| Partner | Pool forecast (days until the free money runs out) + fraud flags (possible duplicates, high-cost outliers) | `PStore.forecast()`, `PStore.flags()` |
| Member, Provider, Partner | Unified case timeline: every claim, pre-authorization and bill as one timeline with a step tracker, plus "Simulate next update" for demos | `*/activity.html`, `assets/js/cases.js` |
| All | Omnichannel alerts: per-topic preferences for in-app, SMS, WhatsApp and email (Account menu, "Alert preferences"), with on-screen message previews | `Notify` in `assets/js/cases.js` |
| Member | Care plan: personal, explainable preventive-care suggestions per family member, with done / later, a progress count and a consent switch | `member/care.html`, `assets/js/wellness.js` |
| HR | Wellbeing: anonymous group totals only (groups under 5 hidden), preventive-care opportunities and suggested HR actions | `hr/wellbeing.html`, `Wellness.cohort()` |
| HR, Partner | Executive briefings: role-specific summary, delivery settings (weekly or monthly, channels, sections), preview, send now, history, print / PDF | `*/briefings.html`, `assets/js/briefings.js` |
| Demo | Guided tour per portal and "Reset demo data" (account menu, top right) | `assets/js/demo.js` |

Notes: the AI assistant and the HR summary are rule-based on the demo data. To use a real AI model, send the question (or the HR figures) plus the policy data to your backend and return text: the UI stays the same. Urdu covers navigation, page titles and the main Member headings; add more entries to the `UR` dictionary in `core.js` to translate further. Camera QR scanning uses the browser's BarcodeDetector (Chrome/Edge on Android and most desktops); elsewhere, type the card number or use the demo card.

## Look and feel

- **Style:** each portal has its own color identity on one shared design system (Member is green: Forest navigation, Dark Emerald actions). Light canvas, rounded cards with soft shadows, a floating side rail, a top bar with search and user chip, and one gradient hero per dashboard. Light is the default. Colors live in `assets/css/themes/<slug>.css`; see "Design system" below.
- **Charts:** `assets/js/charts.js` draws dependency-free SVG charts, colored by each theme's `--chart-palette`.
- **Logo:** `assets/brand/logo.svg` is a vector recreation of the Crescent Care mark. Replace it with the official artwork when you have it (keep the file name), and regenerate the PNG icons in `assets/icons/`.

## Design system (all four portals)

One shared design system, one token file per portal. A portal is switched on by `assets/js/ui.js`, which reads its registry and sets `<html data-ds data-portal="<slug>" data-theme data-surface>` (the `body[data-portal]` attribute used by the page logic is untouched).

- **Add a portal:** add an entry to `PORTALS` in `ui.js`, create `assets/css/themes/<slug>.css` that overrides the token contract below, link `ds.css` + the theme file + `ui.js` in its pages, and map its pages onto the patterns. Nothing else is portal-specific.
- **Token contract (per portal, light and dark):** `--canvas --ink --muted --brand --brand-strong --brand-soft --brand-text --brand-fill --brand-fill-on --mesh-1/2/3 --hero-gradient --gauge-1/2 --glow --focus-ring`, and in dark `--glass-surface --hairline`. Components never hardcode a brand colour.
- **Fixed in every portal:** spacing (4px base), radii, type scale (Bricolage Grotesque for titles and figures, Figtree for body, both self-hosted in `assets/fonts/`), shadows, motion, blur, and the status colours saffron `#F0A22E`, iris `#5668F0`, moss `#3A9D5D`, rose `#E0495A` (chips use a dot plus label; where a brand hue is close to a status hue the status stays a soft tinted chip).
- **Surface tiers:** `data-surface` is `mac` (rich glass), `desktop` (subtle glass) or `touch` (solid). Settings has Glass effect: Auto / Rich / Subtle / Off. Reduced transparency and a missing `backdrop-filter` fall back to solid.
- **Shell:** floating rail on desktop, bottom tab bar on small screens, Ctrl or Cmd + K palette, Settings sheet, system theme by default. Tables become cards under 820px, keep a sticky first column above that, and modals become bottom sheets (`CC.modal({ side: true })` gives a side drawer).
- **Components in `ds.css` / `ui.js`:** Button, status chips, sliding tabs, Card, DataTable, Drawer/Sheet, Modal, Switch, Stepper, Toast, Skeleton, EmptyState, command palette and `DS.gaugeSegments()` (the crescent gauge for any list of segments).
- **Motion:** the only choreographed moment is the dashboard gauge sweep and count-up. Page changes use view transitions where supported.

### Sign-in pages and checks

- **Sign-in:** `assets/js/login-shell.js` (`LoginShell.mount(portal)`) and `assets/css/login.css` give all four sign-in pages one structure and four colour identities (per-portal glow colours live only in `login-shell.js`).
- **Page audit:** `scripts/check-pages.js` opens every page of every portal in light and dark and reports h1 count, sideways overflow, empty buttons and text under WCAG AA. Load it from any page and run `CheckPages.run().then(CheckPages.print)` (options: `portals`, `themes`, `widths`, `surfaces`).
- **Portal tokens that are not colours of the brand:** `--paper-accent` (accent text on the always-white briefing paper) and `--chart-palette` (chart series, comma separated) are set per portal in its theme file.

## Folder structure

```
index.html                 Portal launcher
manifest.webmanifest, sw.js  Installable app + offline cache
assets/css/main.css        Design system (tokens, layout, components); accent colour per portal
assets/js/core.js          Shell (sidebar/topbar/account menu), session, icons, tables, modals, tabs, toasts, gauges, CSV export
assets/js/charts.js        Dependency-free SVG charts: bar, horizontal bar, line, combo (dual axis), doughnut
assets/js/demo.js          Guided tour + reset demo data (account menu)
assets/js/assistant.js     "Ask Crescent" member assistant
assets/vendor/qrcode.js    QR code generator (qrcode-generator 1.4.4, MIT)
assets/icons/              App icons
assets/js/data.js          Mock data for Member, HR, Provider (seeded, so it is the same on every load)
assets/js/member.js        Member helpers (Doctor Online, submitted-claim storage, totals)
assets/js/hr.js            HR helpers (claim aggregation)
assets/js/provider.js      Provider helpers (claim pop-up, national ID mask, approval/bill storage)
assets/js/partner-store.js Partner data + ALL business rules (pool cover, maker-checker, bridge funding, versions…)
assets/js/partner.js       Partner UI helpers (shell, badges, review → confirm → result flow)

member/   login (shared with HR), dashboard, card, family, utilization, claims, hospitals, doctor, profile
hr/       dashboard, reports, downloads, board-report
provider/ login, dashboard, reports, approval (5-step wizard), bills
partner/  login, overview, claims, claim (details), approvals, bridge
          admin-partners, admin-users   (portal administrator only)
```

## How a page is built

Each page is just its content:

```html
<body data-portal="hr" data-page="reports" data-title="Reports">
  <main id="page"> …content… </main>
  <script src="../assets/js/core.js"></script> …
```

`CC.initShell()` wraps `#page` with the sidebar, top bar and account menu, highlights the nav item, and sends the user to the sign-in page if there is no session. Navigation for each portal is defined in `PORTALS` in `core.js`.

## Connecting the real backend

- **Data:** replace the objects in `data.js` (Member/HR/Provider) with `fetch` calls, keeping the same field names, or map your API fields to them.
- **Partner:** every function exported by `PStore` (`decide`, `approveProposal`, `rejectProposal`, `withdrawProposal`, `selectBridge`, `takeOff`, `poolFigures`, `pipeline`, `addPartner`, `saveUser`, …) maps one-to-one to a backend endpoint. Keep the rules on the server too; the copies here only make the UI usable.
- **Auth:** `CC.session` stores a demo session in `localStorage`. Replace it with your token/cookie handling (Partner: SSO).
- **Downloads:** `CC.fakeDownload()` stands in for document endpoints (insurance card, forms, claim files).

## Spec coverage notes

- HR "Outstanding" = Valid Claim + Requirement + Pre-Authorization.
- Partner pool health: *Overdrawn* if free < 0; *Running low* if free < 25% of the balance, or free < the amount pending review.
- Finance-head decisions on bridge requests happen outside the portal (as in the spec). The demo data includes one request already approved (`BFR-219`) so the selection step can be tried.
- Out of scope, as the spec says: pool top-ups, test-only tools, and payee bank details.

## New feature notes (demo behaviour)

- **No backend yet.** Cases are built from each portal's seeded data. "Simulate next update" saves progress in this browser only. To go live, replace `build*()` in `cases.js` with a shared case API.
- **Messages are previews.** `Notify.deliver()` is the single place to connect your SMS, WhatsApp and email provider.
- **Care plan rules** are plain, reviewable code in `wellness.js`. Have a clinician sign them off before real use. They are not medical advice.
- **HR privacy:** the Wellbeing page only shows group totals. `Wellness.MIN_GROUP` (5) hides small groups. Keep this rule when you connect real data.
- **Briefings** are generated from live portal numbers. Scheduling is simulated: run `Briefings.build()` on a server schedule and send it with your email service.
