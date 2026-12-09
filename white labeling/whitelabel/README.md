# White-label portal (one app)

```powershell
pip install -r whitelabel/requirements.txt      # first time only
python whitelabel/seed.py       # first time only: accounts and the login sheet
python whitelabel/server.py     # then open http://127.0.0.1:5600
```

The Member Portal is the React app in `member-portal-redesign` (one folder up). Build it once for this server, and
again after changing it:

```powershell
cd ..                            # member-portal-redesign
npm install                      # first time only
npm run build:whitelabel         # writes dist-whitelabel/, which the server serves at /member/
```

Until it is built, member sign-ins get a page saying so. Another build folder can be given with `WL_MEMBER_APP`.

For AI colors, copy `whitelabel/.env.example` to `whitelabel/.env` and add your Groq key.

Tests (temporary data, no AI calls):

```powershell
python -B -m pytest whitelabel/tests -q -p no:cacheprovider
```

## Hierarchy

Admin → Partner (up to 10) → Client (3 to start) → Member (4 to start).
Logins are in `whitelabel/data/login-credentials.xlsx` (not committed to git).
Everyone signs in at `/`, or at their partner's own page `/p/<partner id>`.

## Looks and names

1. Admin uploads a partner's logo (or several at once; each file name becomes the partner name). SVG is converted in the browser.
2. The partner card then offers **Partner**, **Client** and **Member**. Each opens three looks built from the logo:
   **Signature** (original menu), **Bold** (deep colored menu) and **Fresh** (light menu). The AI chooses the base
   colors; if it cannot, they are measured from the logo.
3. **Preview** shows the real portal with a bar to switch looks. **Approve and apply** makes one live for that portal.
4. A black-and-white logo offers only **Default** (the original portal colors). Colorful logos never offer Default.

The logo and name appear as soon as they are uploaded; colors change only after approval. The approved look
reaches every part of the portal: menus, buttons, text, lines, charts, cards, the board report, light and dark.
Every color is checked for contrast against what it sits on (text 4.5:1, icons 3:1). Success, warning and danger
colors keep their meaning.

## Color audit

Opens every Partner, Client and Member page in light and dark with test logos, and lists any text or icon under
the contrast target and any original portal color still showing. Needs `pip install playwright` (it uses Edge,
or run `playwright install chromium`).

```powershell
python whitelabel/audit_colors.py                            # blue, yellow and teal logos, look 1
python whitelabel/audit_colors.py --look 2 --color "#C8102E" # any look and logo color
python whitelabel/audit_colors.py --portal member            # one portal only (the Member Portal at laptop and phone width)
```

Members' pages are the React app's, so build it first (see the top of this page). The audit also lists colors the
app keeps on purpose: status colors (SOS, warnings), the map's attribution, and the clothes in the family drawings.

## Member Portal (React)

Members sign in here like everyone else and land on `/member/`, the React app. The server adds two things to its
page, and the app does the rest (`src/lib/whitelabel.ts` in member-portal-redesign):

- `/wl/context.js` sets `window.WL`: the member's name, employer, the partner's name, logo and helpline, and whether
  an admin is viewing or previewing. The app then shows the partner instead of Crescent Care everywhere (menu, health
  card, salient features, letters, helpline, page titles), starts signed in (the server's session is the one that
  counts), and sends Sign out, the idle timeout and Change password to this server's pages. The demo data takes the
  account's names, the employer, and the partner as insurer, and each account keeps its own saved demo data.
- `/wl/theme.css` is the approved look, built by `member_app.py` for the app's own color variables (phones and
  laptops, light and dark), with the look's menu, banner, corners and font. Text is contrast-checked as above.

The Home banners that advertise other insurers are replaced by one welcome slide in the partner's colors. While the
admin previews the Member Portal, the same bar as in the other portals switches looks, approves one, or goes back.
The old static member pages (`member/*.html`) are no longer served; their addresses lead to `/member/`.

## Accounts and client logos

Partners add and remove their own clients and members, reset their passwords and upload client logos under
**My clients**. Clients see their members under **My members**. The admin can upload client logos from a partner
card. The Client Portal shows the partner's logo and the client's logo; other portals show the partner's logo.
New and reset passwords must be changed at first sign-in.

## Current limits

- Local demo: no HTTPS, and the server listens on 127.0.0.1 only. Do not expose it to a network as it is.
- Data is a JSON file. There is no database.
- Claims, policies and pools are generated demo data, varied per account. Saved demo actions stay in the browser.
  In the Member Portal only the names vary (member, family, employer, insurer); its figures are the app's demo data.
- The Member Portal runs on its in-browser demo data (`mock` API mode). A shared health-records link only opens in
  the browser that made it, and only while signed in, because the server asks every visitor to `/member/` to sign in.
- Partners have a `helpline` field (set through `PUT /api/admin/partners/<id>`); the admin page has no box for it
  yet. Without one, the Member Portal shows the demo helpline.
- `seed.py --reset` creates new passwords and removes uploaded logos.
