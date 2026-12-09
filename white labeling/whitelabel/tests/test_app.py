"""End-to-end tests of the white-label app on temporary data. The AI is never called.

    python -B -m pytest whitelabel/tests -q -p no:cacheprovider
"""
import io
import json
import os
import sys
import tempfile
from pathlib import Path

import pytest

os.environ["WL_DATA"] = tempfile.mkdtemp(prefix="wl-test-")
# a stand-in for the Member Portal's build (npm run build:whitelabel), so the tests do not need Node
MEMBER_APP = Path(tempfile.mkdtemp(prefix="wl-member-app-"))
(MEMBER_APP / "assets").mkdir()
(MEMBER_APP / "index.html").write_text(
    '<!doctype html>\n<html lang="en">\n  <head>\n    <link rel="icon" type="image/png" href="/member/assets/images/ccpl-mark.png" />\n'
    '    <meta name="theme-color" content="#2e4c47" />\n    <title>Member Portal · Crescent Care</title>\n  </head>\n'
    '  <body><div id="app"></div><script type="module" src="/member/assets/index-abc.js"></script></body>\n</html>\n', encoding="utf-8")
(MEMBER_APP / "assets" / "index-abc.js").write_text("console.log('app')", encoding="utf-8")
(MEMBER_APP / "manifest.webmanifest").write_text('{"name": "Crescent Care Member Portal"}', encoding="utf-8")
os.environ["WL_MEMBER_APP"] = str(MEMBER_APP)
sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from fastapi.testclient import TestClient  # noqa: E402
from openpyxl import load_workbook  # noqa: E402
from PIL import Image, ImageDraw  # noqa: E402

import colors as palette  # noqa: E402
import db as store  # noqa: E402
import member_app  # noqa: E402
import options  # noqa: E402
import seed  # noqa: E402
import server  # noqa: E402

H = {"X-WL": "1"}
store.ROUNDS = 1000                                  # faster hashing for tests only


def passwords():
    book = load_workbook(store.SHEET, read_only=True)
    found = {r[4]: r[5] for r in book["Logins"].iter_rows(min_row=2, values_only=True)}
    book.close()                                     # a read-only workbook keeps the file open
    return found


def signed_in(username, password=None):
    client = TestClient(server.app)
    response = client.post("/api/login", json={"username": username, "password": password or passwords()[username]})
    assert response.status_code == 200, response.text
    return client


def logo(color="#C8102E"):
    image = Image.new("RGBA", (200, 200), (0, 0, 0, 0))
    ImageDraw.Draw(image).ellipse((10, 10, 190, 190), fill=color)
    out = io.BytesIO()
    image.save(out, "PNG")
    return out.getvalue()


@pytest.fixture(autouse=True)
def fresh(monkeypatch):
    seed.create()
    server.SESSIONS.clear()
    server.FAILED.clear()

    def no_ai(*_):
        raise server.AIError("AI is switched off in tests")
    monkeypatch.setattr(server, "ask_with_retry", no_ai)


def upload(admin, partner="p01", color="#C8102E"):
    response = admin.post(f"/api/admin/partners/{partner}/logo", headers=H, files={"file": ("l.png", logo(color), "image/png")})
    assert response.status_code == 200, response.text
    return response.json()


def apply(admin, portal, option, partner="p01"):
    return admin.post(f"/api/admin/partners/{partner}/apply", headers=H, json={"portal": portal, "option": option})


def css(username):
    return signed_in(username).get("/wl/theme.css").text


def test_hierarchy_is_seeded():
    data = store.load()
    assert len(data["partners"]) == 10 and len(data["clients"]) == 30
    roles = [u["role"] for u in data["users"]]
    assert (roles.count("member"), roles.count("client"), len(roles)) == (120, 30, 161)
    assert len(passwords()) == len(data["users"])


def test_colorful_logo_gives_three_different_looks_per_portal_and_no_default():
    admin = signed_in("admin")
    view = upload(admin)
    assert view["mono"] is False
    for portal in options.PORTALS:
        looks = view["options"][portal]
        assert [o["name"] for o in looks] == ["Signature", "Bold", "Fresh"]
        assert len({(o["mockup"]["rail"], o["mockup"]["fill"], o["mockup"]["hero"]) for o in looks}) == 3
        assert view["applied"][portal] is None
    assert apply(admin, "member", 0).status_code == 400                             # no Default for color logos


def test_black_and_white_logo_offers_only_default():
    admin = signed_in("admin")
    view = upload(admin, color="#000000")
    assert view["mono"] is True and [o["name"] for o in view["options"]["partner"]] == ["Default"]
    assert apply(admin, "partner", 1).status_code == 400
    assert apply(admin, "partner", 0).status_code == 200
    assert css("partner01") == ""                                                   # original colors


def test_colors_change_only_after_approval_and_only_for_that_portal():
    admin = signed_in("admin")
    upload(admin)
    assert css("p01-c1-member1") == "" and css("partner01") == ""
    assert signed_in("p01-c1-member1").get("/assets/brand/logo.png").content.startswith(b"\x89PNG")
    assert apply(admin, "member", 2).status_code == 200
    assert "--p:" in css("p01-c1-member1") and "--brand-fill" not in css("p01-c1-member1")   # the Member Portal's names
    assert css("partner01") == "" and css("p01-client1") == "" and css("p02-c1-member1") == ""
    first = css("p01-c1-member1")
    apply(admin, "member", 3)
    assert css("p01-c1-member1") != first


def test_preview_then_approve():
    admin, member = signed_in("admin"), signed_in("p01-c1-member1")
    upload(admin)
    started = admin.post("/api/admin/partners/p01/preview", headers=H, json={"portal": "client", "option": 1})
    assert started.json()["redirect"] == "/hr/dashboard.html"
    one = admin.get("/wl/theme.css").text
    assert "--brand-fill" in one and '"preview": {"portal": "client", "n": 1' in admin.get("/wl/context.js").text
    assert css("p01-client1") == ""                                                 # nothing is live yet
    assert admin.post("/api/preview/option", headers=H, json={"option": 3}).status_code == 200
    assert admin.get("/wl/theme.css").text != one
    assert admin.get("/api/admin/partners").status_code == 403                      # viewing, not admin
    assert member.post("/api/preview/apply", headers=H).status_code == 403
    assert admin.post("/api/preview/apply").status_code == 403                      # missing header
    assert admin.post("/api/preview/apply", headers=H).json()["redirect"] == "/back-to-admin"
    assert admin.get("/back-to-admin", follow_redirects=False).headers["location"] == "/admin#p01.client"
    assert "--brand-fill" in css("p01-client1")
    view = next(p for p in admin.get("/api/admin/partners").json() if p["id"] == "p01")
    assert view["applied"]["client"]["name"] == "Fresh" and view["applied"]["partner"] is None


def test_new_logo_keeps_approved_look_until_replaced():
    admin = signed_in("admin")
    upload(admin, color="#C8102E")
    apply(admin, "member", 1)
    before = css("p01-c1-member1")
    upload(admin, color="#0055AA")
    assert css("p01-c1-member1") == before
    apply(admin, "member", 1)
    assert css("p01-c1-member1") != before
    admin.delete("/api/admin/partners/p01/brand", headers=H)
    assert css("p01-c1-member1") == ""


@pytest.mark.parametrize("color", ["#FFFF00", "#C8102E", "#7FFFD4", "#EFB9C6", "#36242E", "#1E5BD8"])
def test_text_takes_the_brand_and_stays_readable(color):
    sheet = palette.theme_css("hr", {"primary": color, "secondary": color, "accent": color})
    assert "--ink:" in sheet and "--muted:" in sheet               # the original portal text tint is replaced
    for theme in palette.build_tokens({"primary": color, "secondary": color, "accent": color}).values():
        dark = theme["canvas"] == theme["rail_light"] or palette.luminance(theme["canvas"]) < 0.1
        panels = [theme["canvas"], theme["raised"]] if dark else [theme["canvas"], theme["tint"], theme["rail_light"]]
        assert palette.contrast(theme["ink"], theme["canvas"]) >= 12
        for panel in panels:
            assert palette.contrast(theme["ink"], panel) >= 7                 # WCAG AAA
            assert palette.contrast(theme["muted"], panel) >= 4.5
            assert palette.contrast(theme["text"], panel) >= 4.5           # links and brand text
        for menu_text in (theme["rail_ink"], theme["rail_muted"]):
            assert palette.contrast(menu_text, theme["rail"]) >= 4.5
        assert palette.contrast(theme["highlight"], theme["on_highlight"]) >= 4.5


@pytest.mark.parametrize("color", ["#FFFF00", "#C8102E", "#7FFFD4", "#1E5BD8"])
def test_policy_cards_keep_white_text_readable(color):
    colors = {"primary": color, "secondary": color, "accent": color}
    for theme in ("light", "dark"):
        for _, start, end in palette.card_stops(colors, theme):
            assert palette.contrast(start, "#FFFFFF") >= 7 and palette.contrast(end, "#FFFFFF") >= 7


@pytest.mark.parametrize("color", ["#FFFF00", "#C8102E", "#7FFFD4", "#EFB9C6", "#36242E"])
def test_every_look_keeps_buttons_readable(color):
    base = {"colors": {"primary": color, "secondary": color, "accent": color}, "mono": False}
    for look in options.build(base):
        for theme in palette.build_tokens(look["colors"]).values():
            assert palette.contrast(theme["fill"], theme["on"]) >= 4.5


def test_upgrade_keeps_what_was_live():
    data = store.load()
    p = data["partners"][0]
    for key in ("palette", "applied"):
        p.pop(key)
    store.LOGOS.mkdir(parents=True, exist_ok=True)
    (store.LOGOS / "p01.png").write_bytes(logo())
    p.update(logo="p01.png", colors={"primary": "#C8102E", "secondary": "#36242E", "accent": "#EFB9C6"}, source="AI",
             reason="", draft=None, history=[], design={}, design_draft=None)
    store.save(data)
    server.accounts.migrate()
    p = store.load()["partners"][0]
    assert p["applied"]["member"]["colors"]["primary"] == "#C8102E" and p["palette"]["mono"] is False
    assert "--p:" in css("p01-c1-member1")


def test_old_pages_are_gone():
    admin = signed_in("admin")
    for path in ("/admin/accounts", "/admin/design", "/provider/dashboard.html"):
        assert admin.get(path).status_code == 404, path


def test_roles_cannot_cross():
    member = signed_in("p01-c1-member1")
    assert member.get("/api/admin/partners").status_code == 403
    assert member.get("/partner/overview.html", follow_redirects=False).status_code == 303
    assert member.get("/api/network").status_code == 403
    assert signed_in("admin").post("/api/admin/partners/p01/apply", json={"portal": "member", "option": 1}).status_code == 403


def test_network_shows_only_own_branch():
    partner = signed_in("partner01").get("/api/network").json()
    assert [c["code"] for c in partner["clients"]] == ["P01C1", "P01C2", "P01C3"]
    client = signed_in("p02-client1").get("/api/network").json()
    assert len(client["clients"]) == 1 and len(client["clients"][0]["members"]) == 4


def test_partner_name_replaces_demo_insurer():
    signed_in("admin").put("/api/admin/partners/p01", headers=H, json={"name": "Alpha <Mutual>'"})
    member = signed_in("p01-c1-member1")
    script = member.get("/assets/js/assistant.js").text
    assert "Ask Alpha Mutual" in script and "Ask Crescent" not in script
    page = member.get("/member/").text
    assert "Crescent Care" not in page and "Member Portal · Alpha Mutual" in page
    assert "Crescent Heart Institute" in member.get("/assets/js/member.js").text   # a hospital, not the insurer


def test_files_outside_the_app_are_not_served():
    admin = signed_in("admin")
    for path in ("/.env", "/whitelabel/data/db.json", "/assets/%2e%2e/whitelabel/server.py", "/member/..%2f.gitignore"):
        assert admin.get(path).status_code == 404, path


def test_wrong_passwords_are_limited():
    client = TestClient(server.app)
    codes = [client.post("/api/login", json={"username": "admin", "password": "wrong"}).status_code for _ in range(7)]
    assert codes[:5] == [401] * 5 and codes[5:] == [429] * 2


def test_partner_manages_only_its_own_clients_and_members():
    partner = signed_in("partner01")
    made = partner.post("/api/network/clients", headers=H, json={"name": "Fresh Co", "contact": "Hina Ali"}).json()
    assert made["username"] == "p01-client4" and passwords()[made["username"]] == made["password"]
    member = partner.post("/api/network/clients/p01-c4/members", headers=H, json={"name": "First Hire"}).json()
    assert member["username"] == "p01-c4-member1"
    new = TestClient(server.app)
    first = new.post("/api/login", json={"username": member["username"], "password": member["password"]})
    assert first.json()["redirect"] == "/password"
    assert new.post("/api/password", headers=H, json={"current": member["password"], "new": "a-better-one-9"}).status_code == 200
    assert partner.post(f"/api/network/users/{member['username']}/reset", headers=H).status_code == 200
    assert partner.delete(f"/api/network/users/{member['username']}", headers=H).status_code == 200
    assert partner.delete("/api/network/clients/p01-c4", headers=H).status_code == 200
    for response in (partner.post("/api/network/clients/p02-c1/members", headers=H, json={"name": "Intruder"}),
                     partner.delete("/api/network/clients/p02-c1", headers=H),
                     partner.post("/api/network/users/p02-c1-member1/reset", headers=H),
                     partner.post("/api/network/users/admin/reset", headers=H)):
        assert response.status_code == 404, response.text
    assert signed_in("p01-client1").post("/api/network/clients", headers=H, json={"name": "N", "contact": "C"}).status_code == 403


def test_admin_can_add_and_remove_partners():
    admin = signed_in("admin")
    assert admin.post("/api/admin/partners", headers=H, json={"name": "Eleventh"}).status_code == 400
    assert admin.delete("/api/admin/partners/p10", headers=H).status_code == 200
    assert "partner10" not in passwords()
    assert admin.post("/api/admin/partners", headers=H, json={"name": "Replacement"}).status_code == 200


def test_partner_sign_in_page_only_accepts_its_own_people():
    client = TestClient(server.app)
    assert client.get("/p/p01").status_code == 200 and client.get("/p/p99").status_code == 404
    body = {"username": "p02-client1", "password": passwords()["p02-client1"], "partner": "p01"}
    assert client.post("/api/login", json=body).status_code == 401


def test_client_logo_shows_only_in_that_client_portal():
    admin = signed_in("admin")
    send = lambda who, url: who.post(url, headers=H, files={"file": ("c.png", logo("#0055AA"), "image/png")})
    assert send(admin, "/api/admin/clients/p01-c1/logo").status_code == 200
    client, member, partner = signed_in("p01-client1"), signed_in("p01-c1-member1"), signed_in("partner01")
    assert '"clientLogo": "/api/client-logo/p01-c1"' in client.get("/wl/context.js").text
    for other in (partner, signed_in("p01-client2")):
        assert '"clientLogo": ""' in other.get("/wl/context.js").text
    assert "clientLogo" not in member.get("/wl/context.js").text
    assert client.get("/api/client-logo/p01-c1").content.startswith(b"\x89PNG")
    for outsider in (signed_in("partner02"), signed_in("p01-client2"), TestClient(server.app)):
        assert outsider.get("/api/client-logo/p01-c1").status_code == 404
    assert client.get("/wl/theme.css").text == ""                                    # no color change
    assert admin.delete("/api/admin/clients/p01-c1/logo", headers=H).status_code == 200


def test_partner_uploads_logos_only_for_its_own_clients():
    send = lambda who, cid: who.post(f"/api/network/clients/{cid}/logo", headers=H, files={"file": ("c.png", logo(), "image/png")})
    partner = signed_in("partner01")
    assert send(partner, "p01-c2").status_code == 200
    assert send(partner, "p02-c1").status_code == 404
    assert send(signed_in("p01-client1"), "p01-c1").status_code == 403
    stored = store.LOGOS / "client-p01-c2.png"
    assert stored.is_file() and partner.delete("/api/network/clients/p01-c2", headers=H).status_code == 200
    assert not stored.exists()


def test_refresh_adds_three_more_designs_after_the_first_ones():
    admin = signed_in("admin")
    first = upload(admin, color="#C8102E")["options"]["partner"]
    view = admin.post("/api/admin/partners/p01/more", headers=H).json()
    looks = view["options"]["partner"]
    assert len(looks) == 6 and looks[:3] == first                 # earlier designs stay as they were
    assert len({(o["mockup"]["rail"], o["mockup"]["fill"], o["mockup"]["hero"]) for o in looks}) == 6
    assert apply(admin, "member", 5).status_code == 200
    for look in options.build(store.partner(store.load(), "p01")["palette"]):
        for theme in palette.build_tokens(look["colors"]).values():
            assert palette.contrast(theme["fill"], theme["on"]) >= 4.5


def test_admin_can_change_one_color_of_one_design():
    admin = signed_in("admin")
    upload(admin, color="#C8102E")
    change = lambda body: admin.post("/api/admin/partners/p01/looks/2/color", headers=H, json=body)
    assert change({"role": "action", "color": "not a color"}).status_code == 400
    view = change({"role": "action", "color": "#0055aa"}).json()
    swatches = {s["role"]: s["color"] for s in view["options"]["partner"][1]["mockup"]["swatches"]}
    assert swatches["action"] == "#0055AA"
    assert view["options"]["partner"][0]["mockup"]["swatches"][1]["color"] != "#0055AA"   # other designs unchanged
    upload(admin, color="#C8102E")                                     # a new logo starts fresh
    assert "custom" not in store.partner(store.load(), "p01")["palette"]


# ---------- the Member Portal (React app at /member/) ----------
def test_member_portal_is_the_react_app_with_the_account_added():
    member = signed_in("p01-c1-member1")
    page = member.get("/member/")
    assert page.status_code == 200 and page.headers["cache-control"] == "no-store"
    head = page.text.split("</head>")[0]
    assert head.index('<script src="/wl/context.js">') < head.index("<title>") < head.index('href="/wl/theme.css"')
    assert member.get("/member/claims/CL-1").text == page.text                   # the app's own pages, by address
    assert member.get("/member/assets/index-abc.js").text == "console.log('app')"
    assert member.get("/member/assets/missing.js").status_code == 404
    assert member.get("/member/dashboard.html", follow_redirects=False).headers["location"] == "/member/"
    assert member.get("/member", follow_redirects=False).headers["location"] == "/member/"
    assert "unregister" in member.get("/member/sw.js").text                      # no offline copy of one partner's look
    assert member.get("/", follow_redirects=False).headers["location"] == "/member/"
    for who, home in (("partner01", "/partner/overview.html"), ("p01-client1", "/hr/dashboard.html")):
        assert signed_in(who).get("/member/", follow_redirects=False).headers["location"] == home
    assert TestClient(server.app).get("/member/claims", follow_redirects=False).headers["location"] == "/"


def test_member_context_names_the_account_and_partner():
    member = signed_in("p01-c1-member1")
    assert '"logo": ""' in member.get("/wl/context.js").text                    # no logo yet: the app keeps its own
    admin = signed_in("admin")
    upload(admin)
    admin.put("/api/admin/partners/p01", headers=H, json={"name": "Alpha Mutual", "helpline": "042 111 222 333"})
    script = member.get("/wl/context.js").text
    info = json.loads(script.split("window.WL=", 1)[1].split(";document", 1)[0])
    me, data = store.user(store.load(), "p01-c1-member1"), store.load()
    assert info == {"role": "member", "user": "p01-c1-member1", "name": me["name"], "partner": "Alpha Mutual",
                    "client": store.client(data, "p01-c1")["name"], "logo": "/assets/brand/logo.png",
                    "helpline": "042 111 222 333", "viewing": False, "preview": None}
    assert "setAttribute('data-wl'" in script
    assert "cc.session" not in script                                             # the old portal's session is not needed


def test_member_page_takes_the_partner_logo_and_bar_color_after_approval():
    admin = signed_in("admin")
    upload(admin)
    member = signed_in("p01-c1-member1")
    page = member.get("/member/").text
    assert 'href="/assets/brand/logo.png"' in page and 'content="#2e4c47"' in page   # logo at once, colors later
    apply(admin, "member", 1)
    page = member.get("/member/").text
    colors = store.partner(store.load(), "p01")["applied"]["member"]["colors"]
    assert 'content="%s"' % member_app.theme_color(colors) in page


def test_member_preview_switches_looks_and_returns_to_admin():
    admin = signed_in("admin")
    upload(admin)
    started = admin.post("/api/admin/partners/p01/preview", headers=H, json={"portal": "member", "option": 2})
    assert started.json()["redirect"] == "/member/"
    assert admin.get("/member/").status_code == 200
    script = admin.get("/wl/context.js").text
    assert '"viewing": true' in script and '"preview": {"portal": "member", "n": 2' in script
    bold = admin.get("/wl/theme.css").text
    assert ".s-active-bg" in bold                                                 # Bold: the deep colored menu
    admin.post("/api/preview/option", headers=H, json={"option": 3})
    assert admin.get("/wl/theme.css").text != bold
    assert admin.post("/api/preview/apply", headers=H).json()["redirect"] == "/back-to-admin"
    assert "--p:" in css("p01-c1-member1") and css("p01-client1") == ""


def test_member_looks_differ_and_follow_the_design():
    base = server.read_logo(logo("#C8102E"), "Test")
    sheets = [member_app.css(o["colors"], o["design"]) for o in options.build(base)]
    assert len(set(sheets)) == 3
    assert ".s-active-bg" in sheets[1] and "linear-gradient" in sheets[2]        # Bold menu, Fresh blended banner
    assert member_app.css(None, {}) == ""
    soft = member_app.css(options.build(base)[0]["colors"], {"corners": "soft", "font": "serif"})
    assert "--r-card: 12px" in soft and "Georgia" in soft


@pytest.mark.parametrize("color", ["#FFFF00", "#C8102E", "#7FFFD4", "#EFB9C6", "#36242E", "#1E5BD8", "#0F9D8A", "#F2C200"])
def test_member_colors_stay_readable(color):
    base = {"colors": palette.from_extraction([color]), "mono": False}
    for look in options.build(base):
        k = member_app.tokens(look["colors"])
        L, D = k["light"], k["dark"]
        ok = lambda fg, bg, need=4.5: palette.contrast(fg, bg) >= need
        # light: buttons, banners and the text on pages, cards, tiles and the menu
        assert ok(L["on"], L["fill"]) and ok(palette.WHITE, L["hero"]) and ok(L["hero_soft"], L["hero"])
        assert all(ok(L["ink"], bg, 7) for bg in (L["page"], L["card"], L["surface3"]))
        assert all(ok(L["mute"], bg) for bg in (L["page"], L["card"], L["tint"], L["surface3"]))
        assert ok(L["ink_brand"], L["tint"]) and ok(L["ink_brand"], palette.WHITE) and ok(L["seg_ink"], L["fill"])
        assert ok(L["marks"], palette.WHITE, 3) and ok(L["on_marks"], L["marks"])
        assert ok(L["rail_ink"], L["rail"]) and ok(L["rail_on_hi"], L["rail_hi"]) and ok(L["rail_muted"], L["rail"])
        assert ok(L["rail_ink"], palette.mix(L["rail"], palette.WHITE, 0.17)) and ok(L["rail_muted"], palette.mix(L["rail"], palette.WHITE, 0.09))   # menu hover and current item
        # dark: light brand with dark text, laptop buttons with white text
        assert ok(D["on"], D["fill"]) and ok(palette.WHITE, D["button"]) and ok(palette.WHITE, D["hero"])
        assert ok(D["hero_soft"], D["hero"]) and ok(D["hero_soft"], D["phone_hero"])
        assert all(ok(D["ink"], bg, 7) for bg in (D["page"], D["card"], D["raised"]))
        assert all(ok(D["mute"], bg) for bg in (D["page"], D["card"], D["raised"]))
        assert ok(D["ink_brand"], D["tint"]) and ok(D["marks"], D["raised"], 3) and ok(D["on_marks"], D["marks"])
        assert ok(D["rail_ink"], D["rail"]) and ok(D["rail_on_hi"], D["rail_hi"])
        if look["colors"].get("blend"):                                           # white text across the whole banner
            assert ok(palette.WHITE, L["hero_end"]) and ok(palette.WHITE, D["hero_end"])


def test_member_portal_says_when_it_is_not_built(monkeypatch):
    monkeypatch.setattr(server, "MEMBER_APP", MEMBER_APP / "missing")
    page = signed_in("p01-c1-member1").get("/member/")
    assert page.status_code == 503 and "npm run build:whitelabel" in page.text
