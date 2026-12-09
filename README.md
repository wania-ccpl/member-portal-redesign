# Crescent Care Member Portal (frontend)

The member-facing web app from the merged scope document *Member Portal — Scope Document (merged)*.
It is for the policyholder: cover, health cards, claims, usage, panel hospitals, Doctor online, help and
profile, for them and their family.

It uses the CCPL ERP design system (`src/styles/tokens.css` is copied verbatim from `CCPL-ERP-Frontend`),
but is laid out as a consumer app: 44px touch targets, one clear call to action per screen, a bottom tab
bar on phones, plain-language statuses, English and Urdu (right to left), light and dark.

## Run

```powershell
npm install
npm run dev        # http://localhost:5177
```

Or start `member-portal-web` from `EFU-PAS/.claude/launch.json`.

Checks: `npm run typecheck`, `npm run lint`, `npm test`, `npm run build`.

## Demo sign-in (mock mode, made-up data)

| | |
| --- | --- |
| CNIC | 35202-1234567-1 |
| Password | Member@123 |
| One-time code | 123456 (new device, activation) |
| Activation link | http://localhost:5177/activate?token=demo |

Profile > *Reset demo data* puts the demo back to its starting state.

## API modes

`VITE_API_MODE=mock` (default) uses `src/api/mock`, an in-browser stand-in for the ccpl-api member module.
`VITE_API_MODE=live` uses `src/api/http-api.ts`, which calls `/api/member/*` (proxied to ccpl-api on port 3001
in dev). Both implement `src/api/contract.ts`, so screens don't change when the backend arrives. The proposed
endpoint paths in `http-api.ts` still need agreeing with the backend.

## Structure

```
src/
  api/            contract.ts (the member API), types.ts, mock/, http-api.ts, queries.ts (TanStack Query hooks)
  components/     ui/ (primitives), layout/ (shell, sign-in layout), domain.tsx, document-picker.tsx, qr-code.tsx
  lib/            claim-status.ts (devser status → member status), format.ts, i18n.ts, theme.ts
  routes/         file-based routes; _app/* are the signed-in screens
  store/          session.ts (token in sessionStorage; language and chosen policy in localStorage)
  styles/         tokens.css (ERP, verbatim), components.css (mp-* member components)
```

## Screens (scope document → route)

Sign in `/login` · Activation `/activate` · Forgot password `/forgot-password` · Home `/` · Coverage `/coverage` ·
Health card `/card` · Claims `/claims` · New claim `/claims/new` · Claim detail `/claims/:id` · Usage `/usage` ·
My family `/family` · Hospitals `/hospitals` · Doctor online `/doctor` · Help `/help` · Profile `/profile` ·
Notifications `/notifications`.

## White label

The same app is the Member Portal of the white-label server in `white labeling/whitelabel` (see its README): each
partner's members see the partner's name, logo, helpline and approved colors instead of Crescent Care's.

```powershell
npm run build:whitelabel   # dist-whitelabel/, served by the white-label server at /member/ (demo data)
```

When the server serves the page it sets `window.WL` and adds a style sheet with the partner's look. Everything the app
does with it is in `src/lib/whitelabel.ts` (`BRAND`, `WL`), `src/api/mock/whitelabel.ts` (the account's names in the
demo data), `src/components/whitelabel/preview-bar.tsx` (the admin's preview bar) and `src/styles/whitelabel.css`.
Without `window.WL` (`npm run dev`, a normal build, the prototype) nothing changes: the portal is Crescent Care's.
Brand text and logos in components come from `BRAND`, never a hard-coded "Crescent Care", so they follow the partner.

## How cover is modelled

One CNIC can be on several policies (for example an employer's group policy and one bought personally).
Each policy covers either only the member (`coverType: 'self'`) or the member and their family
(`'family'`). OPD, hospitalisation, maternity and the rest are **benefits inside a policy**, grouped by
category; each benefit can apply to some relations only (parents' hospitalisation) and can be a
sub-limit of a main benefit (dental within OPD). A member only ever sees their own plan. Coverage, Health
card, Claims and Usage show one policy at a time; the policy picker appears only when a member has more
than one. See `src/lib/cover.ts`.

## Not done yet

- Backend: the ccpl-api member module and its endpoints; the policy schedule and approval-letter PDFs are placeholders.
- Offline health card (needs a service worker); the web manifest is in place.
- Urdu covers navigation, statuses and main labels; longer help text is still English pending a native review.
- Doctor online opens the teleconsult app's patient page; single sign-on hand-over needs consult-api support.
