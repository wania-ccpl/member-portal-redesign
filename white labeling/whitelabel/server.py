"""One app, one address: sign-in, Admin portal, and the Partner, Client and Member portals.

    python whitelabel/server.py      then open http://127.0.0.1:5600

The existing portal files are not edited. The server adds the signed-in account, the partner's
colors and the partner's name to each page as it is served. Local use only: it listens on 127.0.0.1.

The Member Portal is the React app in member-portal-redesign. Build it once for this server
(npm run build:whitelabel, in member-portal-redesign) and it is served at /member/; it reads the
account and partner from /wl/context.js and takes its colors from /wl/theme.css (member_app.py).
"""
import hashlib
import json
import logging
import os
import re
import secrets
import sys
import time
from pathlib import Path

import uvicorn
from fastapi import FastAPI, File, HTTPException, Request, Response, UploadFile
from fastapi.responses import FileResponse, HTMLResponse, JSONResponse, RedirectResponse

HERE = Path(__file__).resolve().parent
REPO = HERE.parent
sys.path.insert(0, str(HERE))

import accounts  # noqa: E402
import colors as palette  # noqa: E402
import db as store  # noqa: E402
import design  # noqa: E402
import member_app  # noqa: E402
import options  # noqa: E402
from ai import AIError, GroqAdapter, make_adapter  # noqa: E402
from config import load_env_file, load_settings  # noqa: E402
from logo import LogoRejected, clean_logo  # noqa: E402

load_env_file(HERE / ".env")
log = logging.getLogger("whitelabel")

PORT = int(os.environ.get("WL_PORT", "5600"))
COOKIE = "wl_session"
SESSION_HOURS = 12
SESSION_FILE = store.DATA / "sessions.json"
TRIES, WINDOW = 5, 300                              # wrong passwords allowed per account in five minutes
PORTAL_ROLE = {"partner": "partner", "hr": "client", "member": "member"}
HOME = {"admin": "/admin", "partner": "/partner/overview.html", "client": "/hr/dashboard.html",
        "member": "/member/"}
# the Member Portal (React): its white-label build, made by `npm run build:whitelabel` in member-portal-redesign
MEMBER_APP = Path(os.environ.get("WL_MEMBER_APP") or REPO.parent / "dist-whitelabel")
SLUG = {"partner": "partner-in", "client": "hr", "member": "member"}
NO_STORE = {"Cache-Control": "no-store"}
FAILED: dict[str, list[float]] = {}

app = FastAPI(title="White-label portal", docs_url=None, redoc_url=None, openapi_url=None)


@app.middleware("http")
async def guard(request: Request, call_next):
    if request.url.hostname not in ("127.0.0.1", "localhost", "testserver"):
        return Response("Unknown host", status_code=400)
    response = await call_next(request)
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["X-Frame-Options"] = "SAMEORIGIN"
    response.headers["Referrer-Policy"] = "same-origin"
    return response


def clean_name(value, limit=60) -> str:
    """Names are written into pages and scripts, so quotes, brackets and backslashes are removed."""
    return re.sub(r"[\x00-\x1f<>\"'`\\]", "", str(value or "")).strip().lstrip("=+@")[:limit]


# ---------- sessions ----------
def read_sessions() -> dict:
    try:
        saved = json.loads(SESSION_FILE.read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return {}
    return {k: v for k, v in saved.items() if v.get("until", 0) > time.time()}


def write_sessions() -> None:
    SESSION_FILE.parent.mkdir(parents=True, exist_ok=True)
    SESSION_FILE.write_text(json.dumps(SESSIONS), encoding="utf-8")


SESSIONS: dict[str, dict] = read_sessions()          # token -> {user, admin, until}


def drop_sessions(usernames) -> None:
    for token in [t for t, s in SESSIONS.items() if s["user"] in usernames]:
        SESSIONS.pop(token)
    write_sessions()


def session_of(request: Request) -> dict | None:
    s = SESSIONS.get(request.cookies.get(COOKIE, ""))
    return s if s and s["until"] > time.time() else None


def current(request: Request):
    s = session_of(request)
    if not s:
        return None, None
    data = store.load()
    return data, store.user(data, s["user"])


def check_write(request: Request):
    if request.method != "GET" and request.headers.get("x-wl") != "1":
        raise HTTPException(403, "Request not allowed")


def require_admin(request: Request):
    data, user = current(request)
    if not user or user["role"] != "admin":
        raise HTTPException(403, "Admin sign-in required")
    check_write(request)
    return data


# ---------- sign-in ----------
@app.post("/api/login")
async def login(request: Request):
    body = await request.json()
    username = str(body.get("username", "")).strip().lower()[:80]
    recent = [t for t in FAILED.get(username, []) if t > time.time() - WINDOW]
    if len(recent) >= TRIES:
        raise HTTPException(429, "Too many wrong passwords. Wait five minutes and try again.")
    data = store.load()
    user = store.user(data, username)
    wanted = body.get("partner")
    allowed = user and (not wanted or user["partner"] == wanted or user["role"] == "admin")
    if not allowed or not store.check_password(str(body.get("password", "")), user["password"]):
        FAILED[username] = recent + [time.time()]
        raise HTTPException(401, "Wrong username or password")
    FAILED.pop(username, None)
    token = secrets.token_urlsafe(32)
    with store.LOCK:
        SESSIONS[token] = {"user": username, "admin": None, "until": time.time() + SESSION_HOURS * 3600}
        write_sessions()
    response = JSONResponse({"redirect": "/password" if user.get("must_change") else HOME[user["role"]]})
    response.set_cookie(COOKIE, token, httponly=True, samesite="strict", max_age=SESSION_HOURS * 3600)
    return response


@app.post("/api/password")
async def change_password(request: Request):
    check_write(request)
    s = session_of(request)
    if not s or s["admin"]:
        raise HTTPException(403, "Sign in as yourself to change a password")
    body = await request.json()
    new = str(body.get("new", ""))
    with store.LOCK:
        data = store.load()
        user = store.user(data, s["user"])
        if not store.check_password(str(body.get("current", "")), user["password"]):
            raise HTTPException(400, "The current password is wrong")
        if len(new) < 8 or new == body.get("current") or new.lower() == user["username"]:
            raise HTTPException(400, "Use at least 8 characters, different from the old password and the username")
        user["password"], user["must_change"] = store.hash_password(new), False
        store.save(data)
        accounts.sheet_upsert([accounts.row_for(data, user, "(changed by the user)")])
    return {"redirect": HOME[user["role"]]}


@app.get("/back-to-admin")
def back_to_admin(request: Request):
    s = session_of(request)
    if s and s["admin"]:
        with store.LOCK:
            seen = s.pop("preview", None)
            s["user"], s["admin"] = s["admin"], None
            write_sessions()
        return RedirectResponse("/admin" + ("#%s.%s" % (seen["partner"], seen["portal"]) if seen else ""), 303)
    return RedirectResponse("/", 303)


@app.get("/signout")
def signout(request: Request):
    s = session_of(request)
    if s and s["admin"]:                      # "Log out" while viewing a portal returns to Admin
        return RedirectResponse("/back-to-admin", 303)
    _, user = current(request)
    home = "/p/%s" % user["partner"] if user and user["partner"] else "/"
    with store.LOCK:
        SESSIONS.pop(request.cookies.get(COOKIE, ""), None)
        write_sessions()
    response = RedirectResponse(home + "?signedout=1", 303)
    response.delete_cookie(COOKIE)
    return response


# ---------- a partner's own sign-in page (public: name and colors only) ----------
def public_partner(partner_id):
    p = store.partner(store.load(), partner_id)
    if not p:
        raise HTTPException(404, "No such partner")
    return p


@app.get("/p/{partner_id}")
def partner_signin(partner_id: str):
    public_partner(partner_id)
    return FileResponse(HERE / "static" / "signin.html", headers=NO_STORE)


@app.get("/api/brand/{partner_id}")
def brand_info(partner_id: str):
    p = public_partner(partner_id)
    chosen = p["applied"].get("partner")
    return {"id": p["id"], "name": p["name"], "logo": bool(p["logo"]),
            "colors": palette.build_tokens(chosen["colors"])["light"] if chosen and not chosen["default"] else None}


@app.get("/api/brand/{partner_id}/logo")
def brand_public_logo(partner_id: str):
    p = public_partner(partner_id)
    if not p["logo"]:
        raise HTTPException(404, "No logo")
    return FileResponse(store.LOGOS / p["logo"], headers=NO_STORE)


# ---------- admin: logo and the three looks ----------
def find_partner(data, partner_id):
    p = store.partner(data, partner_id)
    if not p:
        raise HTTPException(404, "No such partner")
    return p


def partner_view(data, p):
    base = p["palette"]
    looks = options.build(base)
    return {"id": p["id"], "name": p["name"], "hasLogo": bool(p["logo"]),
            "mono": bool(base and base["mono"]), "source": base["source"] if base else "", "reason": base["reason"] if base else "",
            "applied": {r: ({"n": a["n"], "name": a["label"]} if (a := p["applied"].get(r)) else None) for r in options.PORTALS},
            "options": {r: [{"n": o["n"], "name": o["name"], "description": o["description"], "mockup": options.mockup(o, r)}
                            for o in looks] for r in options.PORTALS},
            "clients": [{"id": c["id"], "name": c["name"], "hasLogo": bool(c.get("logo"))}
                        for c in data["clients"] if c["partner"] == p["id"]]}


def change(partner_id, edit):
    with store.LOCK:
        data = store.load()
        p = find_partner(data, partner_id)
        edit(p)
        store.save(data)
        return partner_view(data, p)


def color_adapter():
    """Choosing three colors needs a short reply. The backend's default reserves 6000 reply tokens,
    which alone can exceed Groq's free per-minute allowance and gets the request refused."""
    settings = load_settings()
    if settings.ai_provider == "groq" and settings.groq_api_key:
        extra = {"temperature": 0.2, "reasoning_effort": "none", **settings.groq_extra_params}
        return GroqAdapter(settings.groq_api_key, settings.ai_model, settings.ai_timeout_s,
                           extra_params=extra, max_completion_tokens=700)
    return make_adapter(settings)


def ask_with_retry(png: bytes, found: list[str], name: str) -> dict:
    """If the provider asks for a short pause, wait that long and try once more."""
    try:
        return palette.ask_ai(color_adapter(), png, found, name)
    except AIError as exc:
        wait = re.search(r"about (\d+(?:\.\d+)?) seconds", str(exc))
        if not (exc.rate_limited and wait and float(wait.group(1)) <= 30):
            raise
        time.sleep(float(wait.group(1)) + 1)
        return palette.ask_ai(color_adapter(), png, found, name)


def read_logo(png: bytes, name: str) -> dict:
    """The partner's palette: the AI chooses; if it cannot, the logo is measured instead."""
    found = palette.extract_colors(png)
    if palette.is_monochrome(found):
        return {"colors": palette.from_extraction(found), "mono": True, "source": "Logo measurement",
                "reason": "This logo is black and white."}
    try:
        small = clean_logo(png, max_bytes=4_000_000, max_px=256)   # fewer image tokens
        chosen = ask_with_retry(small, found, name)
        reason = chosen.pop("reason")
        return {"colors": chosen, "mono": False, "source": "AI", "reason": reason}
    except Exception as exc:  # any provider or format problem falls back safely
        log.warning("AI color choice failed: %s", type(exc).__name__)
        why = str(exc) if isinstance(exc, AIError) else "the AI reply could not be used"
        return {"colors": palette.from_extraction(found), "mono": False, "source": "Logo measurement",
                "reason": "AI not used: %s." % why.rstrip(".")}


@app.get("/api/admin/partners")
def partners(request: Request):
    data = require_admin(request)
    return [partner_view(data, p) for p in data["partners"]]


@app.post("/api/admin/partners/{partner_id}/logo")
def upload_logo(partner_id: str, request: Request, file: UploadFile = File(...)):
    p = find_partner(require_admin(request), partner_id)
    try:
        png = clean_logo(file.file.read(4_000_001), max_bytes=4_000_000)
    except LogoRejected as exc:
        raise HTTPException(400, str(exc)) from exc
    base = read_logo(png, p["name"])

    def edit(p):
        store.LOGOS.mkdir(parents=True, exist_ok=True)
        p["logo"], p["palette"] = "%s.png" % p["id"], base
        (store.LOGOS / p["logo"]).write_bytes(png)      # approved looks stay until new ones are approved
    return change(partner_id, edit)


@app.delete("/api/admin/partners/{partner_id}/brand")
def clear_brand(partner_id: str, request: Request):
    require_admin(request)

    def edit(p):
        if p["logo"]:
            (store.LOGOS / p["logo"]).unlink(missing_ok=True)
        p.update(logo=None, palette=None, applied={})
    return change(partner_id, edit)


def wanted(body) -> tuple[str, int]:
    portal, number = body.get("portal"), body.get("option")
    if portal not in options.PORTALS or not isinstance(number, int):
        raise HTTPException(400, "Choose a portal and an option")
    return portal, number


def apply_option(partner_id: str, portal: str, number: int):
    def edit(p):
        o = options.find(p["palette"], number)
        if not o:
            raise HTTPException(400, "That option is not available for this logo")
        p["applied"][portal] = {"n": o["n"], "label": o["name"], "colors": o["colors"],
                                "design": o["design"], "default": o["default"]}
    return change(partner_id, edit)


@app.post("/api/admin/partners/{partner_id}/more")
def more_looks(partner_id: str, request: Request):
    """Refresh: three more designs, added after the ones already shown."""
    require_admin(request)

    def edit(p):
        if not p["palette"] or p["palette"]["mono"]:
            raise HTTPException(400, "A black and white logo has only the default colors")
        if p["palette"].get("batches", 1) >= options.MAX_BATCHES:
            raise HTTPException(400, "That is the most designs for one logo. Adjust a color instead.")
        p["palette"]["batches"] = p["palette"].get("batches", 1) + 1
    return change(partner_id, edit)


@app.post("/api/admin/partners/{partner_id}/looks/{number}/color")
async def adjust_color(partner_id: str, number: int, request: Request):
    """Change one color of one design: its base, its buttons or its accent."""
    require_admin(request)
    body = await request.json()
    role, color = body.get("role"), str(body.get("color", "")).strip().upper()
    if role not in ("primary", "action", "accent") or not palette.HEX.match(color):
        raise HTTPException(400, "Choose base, buttons or accent, and a color like #1E5BD8")

    def edit(p):
        if not options.find(p["palette"], number) or options.find(p["palette"], number)["default"]:
            raise HTTPException(400, "That design is not available for this logo")
        p["palette"].setdefault("custom", {}).setdefault(str(number), {})[role] = color
    return change(partner_id, edit)


@app.post("/api/admin/partners/{partner_id}/apply")
async def apply_look(partner_id: str, request: Request):
    require_admin(request)
    return apply_option(partner_id, *wanted(await request.json()))


def preview_account(data, partner_id, portal) -> dict:
    """Whose portal the admin looks at when previewing."""
    mine = [c for c in data["clients"] if c["partner"] == partner_id]
    mine.sort(key=lambda c: not c.get("logo"))            # prefer a client that has its logo
    for c in [None] if portal == "partner" else mine:
        found = next((u for u in data["users"] if u["role"] == portal and u["partner"] == partner_id
                      and (c is None or u["client"] == c["id"])), None)
        if found:
            return found
    raise HTTPException(400, "This partner has no %s account to preview with" % portal)


@app.post("/api/admin/partners/{partner_id}/preview")
async def preview(partner_id: str, request: Request):
    data = require_admin(request)
    portal, number = wanted(await request.json())
    if not options.find(find_partner(data, partner_id)["palette"], number):
        raise HTTPException(400, "That option is not available for this logo")
    target = preview_account(data, partner_id, portal)
    with store.LOCK:
        s = session_of(request)
        s["admin"], s["user"] = s["user"], target["username"]
        s["preview"] = {"partner": partner_id, "portal": portal, "n": number}
        write_sessions()
    return {"redirect": HOME[portal]}


# the bar shown while previewing (the session is "viewing", and was started by the admin)
def previewing(request: Request) -> dict:
    check_write(request)
    s = session_of(request)
    if not s or not s["admin"] or "preview" not in s:
        raise HTTPException(403, "Start a preview from the Admin portal")
    return s


@app.post("/api/preview/option")
async def preview_other(request: Request):
    s = previewing(request)
    number = (await request.json()).get("option")
    if not options.find(find_partner(store.load(), s["preview"]["partner"])["palette"], number):
        raise HTTPException(400, "That option is not available")
    with store.LOCK:
        s["preview"]["n"] = number
        write_sessions()
    return {"ok": True}


@app.post("/api/preview/apply")
def preview_approve(request: Request):
    seen = previewing(request)["preview"]
    apply_option(seen["partner"], seen["portal"], seen["n"])
    return {"redirect": "/back-to-admin"}


@app.get("/api/admin/logo/{partner_id}")
def admin_logo(partner_id: str, request: Request):
    p = find_partner(require_admin(request), partner_id)
    if not p["logo"]:
        raise HTTPException(404, "No logo")
    return FileResponse(store.LOGOS / p["logo"], headers=NO_STORE)


# ---------- admin: names and accounts ----------
def need_name(value):
    name = clean_name(value)
    if not name:
        raise HTTPException(400, "Enter a name")
    return name


@app.put("/api/admin/partners/{partner_id}")
async def edit_partner(partner_id: str, request: Request):
    require_admin(request)
    body = await request.json()
    updates = {}
    if "name" in body:
        updates["name"] = need_name(body["name"])
    if "helpline" in body:
        updates["helpline"] = clean_name(body["helpline"], 30)
    view = change(partner_id, lambda p: p.update(updates))
    view["sheetSaved"] = accounts.sheet_relabel(store.load())
    return view


def edit_accounts(work):
    """Run an (already authorised) account change under the lock, save it and keep the login sheet in step."""
    with store.LOCK:
        data = store.load()
        rows, gone = [], []
        try:
            extra = work(data, rows, gone) or {}
        except ValueError as exc:
            raise HTTPException(400, str(exc)) from exc
        store.save(data)
        saved = True
        if gone:
            drop_sessions(gone)
            saved = accounts.sheet_remove(gone)
        if rows:
            saved = accounts.sheet_upsert(rows) and saved
    return {"sheetSaved": saved, **extra}


def new_client(partner_id, name, contact):
    def work(data, rows, gone):
        find_partner(data, partner_id)
        username, password = accounts.add_client(data, rows, partner_id, name, contact, must_change=True)
        return {"username": username, "password": password}
    return edit_accounts(work)


def owned_client(data, client_id, partner_id=None):
    c = store.client(data, client_id)
    if not c or (partner_id and c["partner"] != partner_id):
        raise HTTPException(404, "No such client")
    return c


def drop_client_logo(c) -> None:
    if c.get("logo"):
        (store.LOGOS / c["logo"]).unlink(missing_ok=True)
    c["logo"] = None


def save_client_logo(client_id, upload, partner_id=None):
    """A client's own logo. It is shown beside the partner's logo and does not change any color."""
    owned_client(store.load(), client_id, partner_id)
    try:
        png = clean_logo(upload.file.read(4_000_001), max_bytes=4_000_000)
    except LogoRejected as exc:
        raise HTTPException(400, str(exc)) from exc
    with store.LOCK:
        data = store.load()
        c = owned_client(data, client_id, partner_id)
        store.LOGOS.mkdir(parents=True, exist_ok=True)
        c["logo"] = "client-%s.png" % c["id"]
        (store.LOGOS / c["logo"]).write_bytes(png)
        store.save(data)
    return {"saved": True}


def remove_client_logo(client_id, partner_id=None):
    with store.LOCK:
        data = store.load()
        drop_client_logo(owned_client(data, client_id, partner_id))
        store.save(data)
    return {"saved": True}


def remove_client(client_id, partner_id=None):
    def work(data, rows, gone):
        c = owned_client(data, client_id, partner_id)
        gone += [u["username"] for u in data["users"] if u["client"] == client_id]
        data["users"] = [u for u in data["users"] if u["client"] != client_id]
        data["clients"].remove(c)
        drop_client_logo(c)
    return edit_accounts(work)


def new_member(client_id, name, partner_id=None):
    def work(data, rows, gone):
        username, password = accounts.add_member(data, rows, owned_client(data, client_id, partner_id), name, must_change=True)
        return {"username": username, "password": password}
    return edit_accounts(work)


def find_account(data, username, partner_id=None):
    user = store.user(data, username)
    inside = user and (not partner_id or (user["partner"] == partner_id and user["role"] in ("client", "member")))
    if not user or user["role"] == "admin" or not inside:
        raise HTTPException(404, "No such account")
    return user


def new_password_for(username, partner_id=None):
    def work(data, rows, gone):
        user = find_account(data, username, partner_id)
        password = accounts.new_password()
        user["password"], user["must_change"] = store.hash_password(password), True
        rows.append(accounts.row_for(data, user, password))
        drop_sessions([username])
        FAILED.pop(username, None)
        return {"username": username, "password": password}
    return edit_accounts(work)


def remove_member(username, partner_id=None):
    def work(data, rows, gone):
        user = find_account(data, username, partner_id)
        if user["role"] != "member":
            raise ValueError("Only members can be removed one at a time. Remove the client instead.")
        data["users"].remove(user)
        gone.append(username)
    return edit_accounts(work)


@app.post("/api/admin/partners")
async def create_partner(request: Request):
    require_admin(request)
    name = clean_name((await request.json()).get("name")) or None

    def work(data, rows, gone):
        username, password = accounts.add_partner(data, rows, name, must_change=True)
        return {"username": username, "password": password}
    return edit_accounts(work)


@app.delete("/api/admin/partners/{partner_id}")
def delete_partner(partner_id: str, request: Request):
    require_admin(request)

    def work(data, rows, gone):
        p = find_partner(data, partner_id)
        gone += [u["username"] for u in data["users"] if u["partner"] == partner_id]
        data["users"] = [u for u in data["users"] if u["partner"] != partner_id]
        for c in [c for c in data["clients"] if c["partner"] == partner_id]:
            drop_client_logo(c)
        data["clients"] = [c for c in data["clients"] if c["partner"] != partner_id]
        data["partners"].remove(p)
        if p["logo"]:
            (store.LOGOS / p["logo"]).unlink(missing_ok=True)
    return edit_accounts(work)


@app.post("/api/admin/partners/{partner_id}/clients")
async def create_client(partner_id: str, request: Request):
    require_admin(request)
    body = await request.json()
    return new_client(partner_id, need_name(body.get("name")), need_name(body.get("contact")))


@app.delete("/api/admin/clients/{client_id}")
def delete_client(client_id: str, request: Request):
    require_admin(request)
    return remove_client(client_id)


@app.post("/api/admin/clients/{client_id}/members")
async def create_member(client_id: str, request: Request):
    require_admin(request)
    return new_member(client_id, need_name((await request.json()).get("name")))


@app.post("/api/admin/users/{username}/reset")
def reset_password(username: str, request: Request):
    require_admin(request)
    return new_password_for(username)


@app.delete("/api/admin/users/{username}")
def delete_member(username: str, request: Request):
    require_admin(request)
    return remove_member(username)


@app.post("/api/admin/view/{username}")
def view_as(username: str, request: Request):
    """The admin looks at a portal as one of its users, without needing that password."""
    target = find_account(require_admin(request), username)
    with store.LOCK:
        s = session_of(request)
        s["admin"], s["user"] = s["user"], target["username"]
        write_sessions()
    return {"redirect": HOME[target["role"]]}


# ---------- partners manage their own clients and members ----------
def require_partner(request: Request) -> str:
    data, user = current(request)
    if not user or user["role"] != "partner" or user.get("must_change") and not session_of(request)["admin"]:
        raise HTTPException(403, "Partner sign-in required")
    check_write(request)
    return user["partner"]


@app.post("/api/network/clients")
async def partner_add_client(request: Request):
    partner_id = require_partner(request)
    body = await request.json()
    return new_client(partner_id, need_name(body.get("name")), need_name(body.get("contact")))


@app.delete("/api/network/clients/{client_id}")
def partner_remove_client(client_id: str, request: Request):
    return remove_client(client_id, require_partner(request))


@app.post("/api/network/clients/{client_id}/members")
async def partner_add_member(client_id: str, request: Request):
    partner_id = require_partner(request)
    return new_member(client_id, need_name((await request.json()).get("name")), partner_id)


@app.post("/api/network/users/{username}/reset")
def partner_reset(username: str, request: Request):
    return new_password_for(username, require_partner(request))


@app.delete("/api/network/users/{username}")
def partner_remove_member(username: str, request: Request):
    return remove_member(username, require_partner(request))


# ---------- client logos (admin, or the partner that owns the client) ----------
@app.post("/api/admin/clients/{client_id}/logo")
def admin_client_logo(client_id: str, request: Request, file: UploadFile = File(...)):
    require_admin(request)
    return save_client_logo(client_id, file)


@app.delete("/api/admin/clients/{client_id}/logo")
def admin_remove_client_logo(client_id: str, request: Request):
    require_admin(request)
    return remove_client_logo(client_id)


@app.post("/api/network/clients/{client_id}/logo")
def partner_client_logo(client_id: str, request: Request, file: UploadFile = File(...)):
    return save_client_logo(client_id, file, require_partner(request))


@app.delete("/api/network/clients/{client_id}/logo")
def partner_remove_client_logo(client_id: str, request: Request):
    return remove_client_logo(client_id, require_partner(request))


@app.get("/api/client-logo/{client_id}")
def client_logo(client_id: str, request: Request):
    data, user = current(request)
    c = store.client(data, client_id) if user else None
    allowed = c and (user["role"] == "admin" or (user["role"] == "partner" and c["partner"] == user["partner"])
                     or user["client"] == c["id"])
    if not allowed or not c.get("logo"):
        raise HTTPException(404, "No logo")
    return FileResponse(store.LOGOS / c["logo"], headers=NO_STORE)


# ---------- what gets added to each portal page ----------
def account(request: Request):
    data, user = current(request)
    if not user or user["role"] == "admin":
        return None
    s = session_of(request)
    p = dict(store.partner(data, user["partner"]))
    chosen, seen = p["applied"].get(user["role"]), s.get("preview")
    previewed = None
    if s["admin"] and seen and seen["partner"] == p["id"] and seen["portal"] == user["role"]:
        previewed = options.find(p["palette"], seen["n"])
        if previewed:
            chosen = previewed
    p["colors"] = chosen["colors"] if chosen and not chosen["default"] else None
    c = store.client(data, user["client"]) if user["client"] else None
    return {"data": data, "user": user, "partner": p, "client": c, "viewing": bool(s["admin"]),
            "design": chosen["design"] if chosen else {},
            "preview": {"portal": user["role"], "n": previewed["n"],
                        "options": [{"n": o["n"], "name": o["name"]} for o in options.build(p["palette"])]} if previewed else None}


def factor(seed: str, low: float, high: float) -> float:
    n = int(hashlib.sha256(seed.encode()).hexdigest()[:8], 16) % 1000
    return round(low + (high - low) * n / 999, 3)


def brand_text(text: str, p: dict) -> str:
    """Replace the demo insurer's name and contacts with the partner's."""
    domain = re.sub(r"[^a-z0-9]", "", p["name"].lower()) or "partner"
    text = text.replace("crescentcare.example", domain + ".example")
    text = text.replace("042-111-000-222", p.get("helpline") or "your insurer helpline")
    text = text.replace("کریسنٹ", p["name"])
    return re.sub(r"\bCrescent(?: Care)?\b(?! Heart)", lambda _: p["name"], text)


@app.get("/wl/context.js")
def context_js(request: Request):
    ctx = account(request)
    if not ctx:
        return Response("location.replace('/');", media_type="text/javascript", headers=NO_STORE)
    data, user, p, c = ctx["data"], ctx["user"], ctx["partner"], ctx["client"]
    role, first = user["role"], user["name"].split(" ")[0]
    if role == "member":
        return Response(member_context(ctx), media_type="text/javascript", headers=NO_STORE)
    if role == "partner":
        key, session = "partner", {"id": "u1", "email": "admin@alphagen.example", "role": "admin", "partner": "AGI",
                                   "name": user["name"], "firstName": first, "subtitle": p["name"] + " · Partner Admin"}
    elif role == "client":
        key, session = "hr", {"name": user["name"], "firstName": first, "subtitle": "HR Manager · " + c["name"],
                              "company": {"name": c["name"], "code": c["code"]}}
    else:
        key, session = "member", {"name": user["name"], "firstName": first, "subtitle": c["name"], "employer": c["name"]}
    info = {"role": role, "key": key, "user": user["username"], "name": user["name"], "partner": p["name"],
            "client": c["name"] if c else "", "code": c["code"] if c else "",
            "viewing": ctx["viewing"], "preview": ctx["preview"],
            "clientLogo": "/api/client-logo/" + c["id"] if role == "client" and c.get("logo") else "",
            "members": [u["name"] for u in data["users"] if c and u["role"] == "member" and u["client"] == c["id"]],
            "scale": {"size": factor(c["id"] if c else p["id"], 0.6, 1.5), "use": factor(user["username"], 0.55, 1.0)},
            "mark": palette.build_tokens(p["colors"]) if p["colors"] else None}
    script = (
        "window.WL=%s;(function(){document.documentElement.setAttribute('data-wl','');try{"
        "var S=Storage.prototype,g=S.getItem,s=S.setItem,r=S.removeItem,ns='wl.'+WL.user+'.';"
        "var k=function(x){x=String(x);return /^cc\\.(?!theme|glass|density|session|lang)/.test(x)?ns+x:x};"
        "S.getItem=function(x){return g.call(this,k(x))};S.setItem=function(x,v){return s.call(this,k(x),v)};"
        "S.removeItem=function(x){return r.call(this,k(x))};"       # each account keeps its own saved demo data
        "['member','hr','partner'].forEach(function(n){localStorage.removeItem('cc.session.'+n)});"
        "localStorage.setItem('cc.session.%s',JSON.stringify(%s));}catch(e){}})();"
    ) % (json.dumps(info), key, json.dumps(session))
    return Response(script, media_type="text/javascript", headers=NO_STORE)


def member_context(ctx) -> str:
    """What the Member Portal (React) reads from window.WL: see src/lib/whitelabel.ts in member-portal-redesign."""
    user, p, c = ctx["user"], ctx["partner"], ctx["client"]
    info = {"role": "member", "user": user["username"], "name": user["name"], "partner": p["name"],
            "client": c["name"] if c else "", "logo": "/assets/brand/logo.png" if p["logo"] else "",
            "helpline": p.get("helpline") or "", "viewing": ctx["viewing"], "preview": ctx["preview"]}
    return "window.WL=%s;document.documentElement.setAttribute('data-wl','');" % json.dumps(info)


@app.get("/wl/theme.css")
def theme_css(request: Request):
    ctx = account(request)
    css = ""
    if ctx and ctx["user"]["role"] == "member":
        css = member_app.css(ctx["partner"]["colors"], ctx["design"])
    elif ctx:
        slug = SLUG[ctx["user"]["role"]]
        if ctx["partner"]["colors"]:
            css = palette.theme_css(slug, ctx["partner"]["colors"])
        css += design.css(slug, ctx["design"])
    return Response(css, media_type="text/css", headers=NO_STORE)


@app.get("/app/logo.js")
def logo_js():
    return FileResponse(HERE / "static" / "logo.js", headers=NO_STORE)


@app.get("/app/base.css")
def base_css():
    return FileResponse(HERE / "static" / "base.css", headers=NO_STORE)


@app.get("/wl/patch.js")
def patch_js():
    return FileResponse(HERE / "static" / "patch.js", headers=NO_STORE)


@app.get("/api/network")
def network(request: Request):
    """The part of the hierarchy below the signed-in account."""
    ctx = account(request)
    if not ctx or ctx["user"]["role"] not in ("partner", "client"):
        raise HTTPException(403, "Only partners and clients have accounts below them")
    data, user, p = ctx["data"], ctx["user"], ctx["partner"]
    mine = [c for c in data["clients"] if c["partner"] == p["id"] and (user["role"] == "partner" or c["id"] == user["client"])]
    people = lambda c, role: [{"name": u["name"], "username": u["username"]} for u in data["users"]
                              if u["role"] == role and u["client"] == c["id"]]
    own = ctx["client"] if user["role"] == "client" else None
    return {"role": user["role"], "partner": p["name"], "logo": bool(p["logo"]), "home": HOME[user["role"]],
            "ownLogo": "/api/client-logo/" + own["id"] if own and own.get("logo") else "",
            "colors": palette.build_tokens(p["colors"])["light"] if p["colors"] else None,
            "clients": [{"id": c["id"], "name": c["name"], "code": c["code"], "hasLogo": bool(c.get("logo")), "contacts": people(c, "client"),
                         "members": people(c, "member")} for c in mine]}


def inject(html: str) -> str:
    html = html.replace("<head>", '<head>\n  <script src="/wl/context.js"></script>', 1)
    html = html.replace("</head>", '  <link rel="stylesheet" href="/wl/theme.css">\n</head>', 1)
    return re.sub(r'(<script src="\.\./assets/js/(?:ui|data|member|partner-store)\.js"></script>)',
                  r'\1<script src="/wl/patch.js"></script>', html)


# ---------- pages and files ----------
def safe_file(folder: str, path: str, root: Path = REPO) -> Path:
    base = (root / folder).resolve()
    target = (base / path).resolve()
    if not target.is_relative_to(base) or not target.is_file() or target.name.startswith("."):
        raise HTTPException(404)
    return target


def page(name: str) -> FileResponse:
    return FileResponse(HERE / "static" / name, headers=NO_STORE)


@app.get("/")
def home(request: Request):
    _, user = current(request)
    if user and "signedout" not in request.query_params:
        return RedirectResponse(HOME[user["role"]], 303)
    return page("signin.html")


@app.get("/admin")
def admin_page(request: Request):
    _, user = current(request)
    if not user or user["role"] != "admin":
        return RedirectResponse("/", 303)
    return page("admin.html")


@app.get("/password")
def password_page(request: Request):
    return page("password.html") if current(request)[1] else RedirectResponse("/", 303)


@app.get("/network")
def network_page(request: Request):
    ctx = account(request)
    if not ctx or ctx["user"]["role"] not in ("partner", "client"):
        return RedirectResponse("/", 303)
    return page("network.html")


@app.get("/index.html")
@app.get("/member/login.html")
@app.get("/partner/login.html")
def old_sign_ins():
    return RedirectResponse("/signout", 303)


@app.get("/sw.js")
def service_worker():
    # no offline cache here: cached pages could show one partner's colors to another
    return Response("self.addEventListener('install',()=>self.skipWaiting());"
                    "self.addEventListener('activate',()=>self.registration.unregister());",
                    media_type="text/javascript", headers=NO_STORE)


@app.get("/manifest.webmanifest")
def manifest(request: Request):
    text = (REPO / "manifest.webmanifest").read_text(encoding="utf-8")
    ctx = account(request)
    if ctx:
        text = brand_text(text, ctx["partner"])
    return Response(text, media_type="application/manifest+json", headers=NO_STORE)


@app.get("/assets/brand/logo.png")
def brand_logo(request: Request):
    ctx = account(request)
    if ctx and ctx["partner"]["logo"]:
        return FileResponse(store.LOGOS / ctx["partner"]["logo"], headers=NO_STORE)
    return FileResponse(REPO / "assets" / "brand" / "logo.png", headers=NO_STORE)


@app.get("/assets/{path:path}")
def assets(path: str, request: Request):
    target = safe_file("assets", path)
    ctx = account(request) if target.suffix == ".js" else None
    if ctx:
        return Response(brand_text(target.read_text(encoding="utf-8"), ctx["partner"]),
                        media_type="text/javascript", headers=NO_STORE)
    return FileResponse(target, headers={"Cache-Control": "no-cache"})


# ---------- the Member Portal (React app) ----------
def member_index(ctx) -> str:
    """The app's page with the account, the partner's name, logo and colors added."""
    html = brand_text((MEMBER_APP / "index.html").read_text(encoding="utf-8"), ctx["partner"])
    if ctx["partner"]["logo"]:
        html = re.sub(r'<link rel="icon"[^>]*>', '<link rel="icon" type="image/png" href="/assets/brand/logo.png" />', html, count=1)
    bar = member_app.theme_color(ctx["partner"]["colors"])
    if bar:
        html = re.sub(r'<meta name="theme-color" content="[^"]*"', '<meta name="theme-color" content="%s"' % bar, html, count=1)
    # context first (it sets data-wl, and sends a signed-out visitor to sign in before the app starts); theme last
    html = html.replace("<head>", '<head>\n    <script src="/wl/context.js"></script>', 1)
    return html.replace("</head>", '  <link rel="stylesheet" href="/wl/theme.css">\n  </head>', 1)


@app.get("/member")
def member_root():
    return RedirectResponse("/member/", 307)


@app.get("/member/{path:path}")
def member_app_page(path: str, request: Request):
    if path == "sw.js":                                  # no offline cache: it could show one partner's look to another
        return service_worker()
    if path == "manifest.webmanifest" and (MEMBER_APP / path).is_file():
        ctx = account(request)
        text = (MEMBER_APP / path).read_text(encoding="utf-8")
        return Response(brand_text(text, ctx["partner"]) if ctx else text,
                        media_type="application/manifest+json", headers=NO_STORE)
    if path and path != "index.html":
        try:
            target = safe_file(MEMBER_APP.name, path, MEMBER_APP.parent)
        except HTTPException:
            target = None
        if target:                                       # the app's own files hold no account or partner data
            hashed = path.startswith("assets/") and target.suffix in (".js", ".css", ".woff2", ".woff")
            return FileResponse(target, headers={"Cache-Control": "public, max-age=31536000, immutable" if hashed else "no-cache"})
        if path.endswith(".html"):                       # the old static member pages
            return RedirectResponse("/member/", 303)
        if "." in path.rsplit("/", 1)[-1]:               # a missing file, not one of the app's pages
            raise HTTPException(404)
    _, user = current(request)                           # any other address is a page of the app
    if not user:
        return RedirectResponse("/", 303)
    if user["role"] != "member":
        return RedirectResponse(HOME[user["role"]], 303)
    ctx = account(request)
    if user.get("must_change") and not ctx["viewing"]:
        return RedirectResponse("/password", 303)
    if not (MEMBER_APP / "index.html").is_file():
        return HTMLResponse('<!doctype html><title>Member Portal</title><p style="font:16px system-ui;margin:40px">'
                            'The Member Portal is not built yet. In <b>member-portal-redesign</b> run '
                            '<code>npm run build:whitelabel</code>, then reload. <a href="/signout">Sign out</a></p>',
                            status_code=503, headers=NO_STORE)
    return HTMLResponse(member_index(ctx), headers=NO_STORE)


@app.get("/{portal}/{name}")
def portal_page(portal: str, name: str, request: Request):
    if portal not in PORTAL_ROLE or not name.endswith(".html"):
        raise HTTPException(404)
    ctx = account(request)
    _, user = current(request)
    if not user:
        return RedirectResponse("/", 303)
    if user["role"] != PORTAL_ROLE[portal]:
        return RedirectResponse(HOME[user["role"]], 303)
    if user.get("must_change") and not ctx["viewing"]:
        return RedirectResponse("/password", 303)
    html = safe_file(portal, name).read_text(encoding="utf-8")
    return HTMLResponse(inject(brand_text(html, ctx["partner"])), headers=NO_STORE)


if __name__ == "__main__":
    accounts.migrate()
    print("White-label portal:  http://127.0.0.1:%d" % PORT)
    uvicorn.run(app, host="127.0.0.1", port=PORT)
