"""Creating and removing accounts, and keeping the Excel login sheet in step."""
import logging
import secrets

from openpyxl import Workbook, load_workbook
from openpyxl.styles import Alignment, Font, PatternFill
from openpyxl.utils import get_column_letter

import colors as palette
import db as store
import design
import options

log = logging.getLogger("whitelabel")
MAX_PARTNERS, CLIENTS_PER_PARTNER, MEMBERS_PER_CLIENT = 10, 3, 4
FIRST = ["Ahmed", "Sana", "Bilal", "Hira", "Omar", "Ayesha", "Usman", "Mariam", "Hamza", "Nida", "Faisal", "Zara",
         "Imran", "Rabia", "Kamran", "Sadia", "Taimur", "Mehwish", "Saad", "Iqra"]
LAST = ["Raza", "Khan", "Malik", "Qureshi", "Siddiqui", "Butt", "Sheikh", "Aziz", "Tariq", "Shah", "Javed", "Hussain"]
TRADES = ["Textiles", "Foods", "Logistics", "Pharma", "Steel", "Energy", "Motors", "Software", "Cement", "Retail"]
WORDS = ["Nimbus", "Harbor", "Cedar", "Summit", "Orchid", "Falcon", "Meridian", "Indus", "Lotus", "Granite",
         "Saffron", "Riverstone", "Beacon", "Atlas", "Juniper", "Monsoon", "Pioneer", "Crescent", "Silverline", "Zenith",
         "Amber", "Northgate", "Palm", "Horizon", "Quartz", "Tamarind", "Skyline", "Emerald", "Anchor", "Marigold"]
ALPHABET = "abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789"
HEAD = ["Role", "Partner", "Client", "Name", "Username", "Password", "Partner ID"]


def new_password() -> str:
    return "".join(secrets.choice(ALPHABET) for _ in range(10))


def person_name(n: int) -> str:
    return "%s %s" % (FIRST[n % len(FIRST)], LAST[(n // len(FIRST) + n) % len(LAST)])


def next_number(taken: list[str], prefix: str) -> int:
    used = [int(x[len(prefix):]) for x in taken if x.startswith(prefix) and x[len(prefix):].isdigit()]
    return max(used, default=0) + 1


def row_for(data, user, password):
    p = store.partner(data, user["partner"]) if user["partner"] else None
    c = store.client(data, user["client"]) if user["client"] else None
    return [user["role"].title(), p["name"] if p else "", c["name"] if c else "", user["name"],
            user["username"], password, user["partner"] or ""]


def add_user(data, rows, role, username, name, partner_id=None, client_id=None, must_change=False):
    password = new_password()
    user = {"username": username, "name": name, "role": role, "partner": partner_id, "client": client_id,
            "password": store.hash_password(password), "must_change": must_change}
    data["users"].append(user)
    rows.append(row_for(data, user, password))
    return password


def add_member(data, rows, client, name=None, must_change=False):
    k = next_number([u["username"] for u in data["users"]], client["id"] + "-member")
    username = "%s-member%d" % (client["id"], k)
    name = name or person_name(len(data["users"]))
    return username, add_user(data, rows, "member", username, name, client["partner"], client["id"], must_change)


def add_client(data, rows, partner_id, name=None, contact=None, members=0, must_change=False):
    j = next_number([c["id"] for c in data["clients"]], partner_id + "-c")
    cid = "%s-c%d" % (partner_id, j)
    n = (int(partner_id[1:]) - 1) * CLIENTS_PER_PARTNER + j - 1
    client = {"id": cid, "partner": partner_id, "code": ("%sC%d" % (partner_id, j)).upper(),
              "name": name or "%s %s Ltd" % (WORDS[n % len(WORDS)], TRADES[n % len(TRADES)])}
    data["clients"].append(client)
    username = "%s-client%d" % (partner_id, j)
    password = add_user(data, rows, "client", username, contact or person_name(n + 7), partner_id, cid, must_change)
    for _ in range(members):
        add_member(data, rows, client, must_change=must_change)
    return username, password


def add_partner(data, rows, name=None, must_change=False):
    free = [i for i in range(1, MAX_PARTNERS + 1) if not store.partner(data, "p%02d" % i)]
    if not free:
        raise ValueError("There are already %d partners" % MAX_PARTNERS)
    i = free[0]
    pid = "p%02d" % i
    data["partners"].append({"id": pid, "name": name or "Partner %02d" % i, "logo": None, "palette": None,
                             "applied": {}, "helpline": ""})
    data["partners"].sort(key=lambda p: p["id"])
    username = "partner%02d" % i
    password = add_user(data, rows, "partner", username, person_name(i * 5), pid, None, must_change)
    for _ in range(CLIENTS_PER_PARTNER):
        add_client(data, rows, pid, members=MEMBERS_PER_CLIENT, must_change=must_change)
    return username, password


# ---------- the login sheet ----------
def new_book():
    book = Workbook()
    sheet = book.active
    sheet.title = "Logins"
    sheet.append(HEAD)
    for cell in sheet[1]:
        cell.font = Font(bold=True, color="FFFFFF")
        cell.fill = PatternFill("solid", fgColor="1F2937")
        cell.alignment = Alignment(vertical="center")
    for index, width in enumerate([10, 24, 28, 22, 22, 22, 12], start=1):
        sheet.column_dimensions[get_column_letter(index)].width = width
    sheet.freeze_panes = "A2"
    info = book.create_sheet("How to sign in")
    for line in [["Start the app", "python whitelabel/server.py"],
                 ["Sign-in address", "http://127.0.0.1:5600"],
                 ["Partner sign-in", "http://127.0.0.1:5600/p/<Partner ID>"],
                 ["Colors", "Admin uploads a partner logo, reviews the draft and publishes it."],
                 ["Keep private", "These are local test passwords. Do not commit or share this file publicly."]]:
        info.append(line)
    info.column_dimensions["A"].width = 20
    info.column_dimensions["B"].width = 90
    return book


def sheet_edit(change) -> bool:
    """Apply a change to the sheet. Returns False if it could not be saved (usually: open in Excel)."""
    try:
        book = load_workbook(store.SHEET) if store.SHEET.is_file() else new_book()
        change(book["Logins"])
        book["Logins"].auto_filter.ref = "A1:G%d" % max(book["Logins"].max_row, 2)
        book.save(store.SHEET)
        return True
    except OSError:
        log.warning("The login sheet is open or cannot be written; close it and repeat the change")
        return False


def sheet_upsert(rows) -> bool:
    def change(sheet):
        where = {sheet.cell(i, 5).value: i for i in range(2, sheet.max_row + 1)}
        for row in rows:
            if row[4] in where:
                for column, value in enumerate(row, start=1):
                    sheet.cell(where[row[4]], column, value)
            else:
                sheet.append(row)
    return sheet_edit(change)


def sheet_remove(usernames) -> bool:
    def change(sheet):
        for i in range(sheet.max_row, 1, -1):
            if sheet.cell(i, 5).value in usernames:
                sheet.delete_rows(i)
    return sheet_edit(change)


def sheet_relabel(data) -> bool:
    """Refresh partner, client and person names without touching passwords."""
    def change(sheet):
        for i in range(2, sheet.max_row + 1):
            user = store.user(data, sheet.cell(i, 5).value)
            if user:
                for column, value in zip((2, 3, 4), row_for(data, user, "")[1:4]):
                    sheet.cell(i, column, value)
    return sheet_edit(change)


# ---------- upgrading data made by an earlier version ----------
OLD_KEYS = ("colors", "source", "reason", "draft", "history", "design", "design_draft", "default")


def upgrade_partner(p) -> bool:
    """Earlier versions stored one color set with drafts; now there is a palette and one approved look per portal."""
    if "applied" in p:
        return False
    draft = p.get("draft") or {}
    if draft.get("logo") and (store.LOGOS / draft["logo"]).is_file():
        p["logo"] = "%s.png" % p["id"]
        (store.LOGOS / draft["logo"]).replace(store.LOGOS / p["logo"])
    applied = {}
    if p.get("colors"):                       # what was live stays live
        for portal in options.PORTALS:
            old = design.clean((p.get("design") or {}).get(portal))
            applied[portal] = {"n": -1, "label": "Earlier colors", "colors": design.lead_colors(p["colors"], old["lead"]),
                               "design": {**old, "lead": "default"}, "default": bool(p.get("default"))}
    base = None
    if p.get("logo") and (store.LOGOS / p["logo"]).is_file():
        found = palette.extract_colors((store.LOGOS / p["logo"]).read_bytes())
        mono = palette.is_monochrome(found)
        known = draft if draft.get("colors") else p
        base = {"colors": known.get("colors") or palette.from_extraction(found), "mono": mono,
                "source": known.get("source") or "Logo measurement", "reason": known.get("reason") or ""}
    for key in OLD_KEYS:
        p.pop(key, None)
    p.update(palette=base, applied=applied)
    p.setdefault("logo", None)
    p.setdefault("helpline", "")
    return True


def migrate() -> None:
    with store.LOCK:
        data = store.load()
        gone = [u["username"] for u in data["users"] if u["role"] == "provider"]
        if gone:                                       # the Provider portal is no longer part of this app
            data["users"] = [u for u in data["users"] if u["role"] != "provider"]
        changed = [upgrade_partner(p) for p in data["partners"]]
        if gone or any(changed):
            store.save(data)
        if gone:
            sheet_remove(gone)
