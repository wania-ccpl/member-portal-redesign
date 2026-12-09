"""Creates 1 admin and 10 partners (each with 3 clients and 4 members per client) and the login sheet.

    python whitelabel/seed.py            first run only
    python whitelabel/seed.py --reset    start again (new passwords, removes uploaded logos and colors)
"""
import secrets
import shutil
import sys

import accounts
import db as store


def build():
    data = {"secret": secrets.token_hex(32), "partners": [], "clients": [], "users": []}
    rows = []
    accounts.add_user(data, rows, "admin", "admin", "White-label Admin")
    for _ in range(accounts.MAX_PARTNERS):
        accounts.add_partner(data, rows)
    return data, rows


def create() -> dict:
    if store.LOGOS.exists():
        shutil.rmtree(store.LOGOS)
    store.LOGOS.mkdir(parents=True)
    data, rows = build()
    store.save(data)
    store.SHEET.unlink(missing_ok=True)
    accounts.sheet_upsert(rows)
    return data


if __name__ == "__main__":
    if store.DB_FILE.exists() and "--reset" not in sys.argv:
        raise SystemExit("Data already exists. Use --reset to start again.")
    data = create()
    roles = ("admin", "partner", "client", "member")
    print("Created", {r: sum(1 for u in data["users"] if u["role"] == r) for r in roles}, "\nLogin sheet:", store.SHEET)
