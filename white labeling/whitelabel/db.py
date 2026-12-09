"""Accounts and hierarchy in one JSON file: Admin -> Partner -> Client -> Member."""
import hashlib
import hmac
import json
import os
import secrets
import threading
from pathlib import Path

ROOT = Path(__file__).resolve().parent
DATA = Path(os.environ.get("WL_DATA") or ROOT / "data")
DB_FILE = DATA / "db.json"
LOGOS = DATA / "logos"
SHEET = DATA / "login-credentials.xlsx"
LOCK = threading.RLock()
ROUNDS = 60_000


def hash_password(password: str, salt: str | None = None) -> str:
    salt = salt or secrets.token_hex(16)
    digest = hashlib.pbkdf2_hmac("sha256", password.encode(), bytes.fromhex(salt), ROUNDS).hex()
    return salt + "$" + digest


def check_password(password: str, stored: str) -> bool:
    salt = stored.split("$", 1)[0]
    return hmac.compare_digest(hash_password(password, salt), stored)


def load() -> dict:
    if not DB_FILE.is_file():
        raise SystemExit("No data yet. Run:  python whitelabel/seed.py")
    return json.loads(DB_FILE.read_text(encoding="utf-8"))


def save(db: dict) -> None:
    DATA.mkdir(parents=True, exist_ok=True)
    temp = DB_FILE.with_suffix(".tmp")
    temp.write_text(json.dumps(db, indent=1), encoding="utf-8")
    os.replace(temp, DB_FILE)


def partner(db: dict, partner_id: str) -> dict | None:
    return next((p for p in db["partners"] if p["id"] == partner_id), None)


def client(db: dict, client_id: str) -> dict | None:
    return next((c for c in db["clients"] if c["id"] == client_id), None)


def user(db: dict, username: str) -> dict | None:
    return next((u for u in db["users"] if u["username"] == username), None)
