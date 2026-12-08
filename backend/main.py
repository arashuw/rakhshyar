import re
import sqlite3
from pathlib import Path
from typing import Any, Dict, Optional

from fastapi import FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware

DB_PATH = Path(__file__).resolve().parent / "rakhshyar.db"

app = FastAPI(title="Rakhshyar Local API", version="0.2.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)


def clean_text(value: Any, max_len: int) -> Optional[str]:
    if not isinstance(value, str):
        return None
    cleaned = re.sub(r"[<>]", "", value).strip()
    return cleaned[:max_len] if cleaned else None


def clean_int(value: Any, min_val: int, max_val: int, default: Optional[int] = None) -> Optional[int]:
    if value is None or value == "":
        return default
    try:
        num = int(value)
    except (TypeError, ValueError):
        return default
    return max(min_val, min(max_val, num))


def get_conn() -> sqlite3.Connection:
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON;")
    return conn


def init_db() -> None:
    with get_conn() as conn:
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS users (
                id TEXT PRIMARY KEY,
                google_sub TEXT UNIQUE,
                email TEXT,
                full_name TEXT NOT NULL,
                phone_number TEXT,
                created_at TEXT DEFAULT CURRENT_TIMESTAMP,
                updated_at TEXT DEFAULT CURRENT_TIMESTAMP
            );
            """
        )
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS vehicles (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                client_id TEXT UNIQUE NOT NULL,
                user_id TEXT NOT NULL,
                brand TEXT NOT NULL,
                model TEXT NOT NULL,
                engine_type TEXT,
                production_year INTEGER,
                mileage_km INTEGER DEFAULT 0,
                technical_notes TEXT,
                updated_at TEXT NOT NULL,
                FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
            );
            """
        )
        conn.commit()


@app.on_event("startup")
def on_startup() -> None:
    init_db()


@app.get("/health")
def health() -> Dict[str, Any]:
    return {"status": "ok", "database": "sqlite_local"}


@app.post("/users/profile")
async def upsert_user_profile(request: Request) -> Dict[str, Any]:
    data = await request.json()
    user_id = clean_text(data.get("id"), 120)
    full_name = clean_text(data.get("full_name"), 100)
    if not user_id or not full_name:
        raise HTTPException(status_code=400, detail="شناسه کاربر و نام و نام خانوادگی الزامی است.")

    email = clean_text(data.get("email"), 255)
    google_sub = clean_text(data.get("google_sub"), 150)
    phone = clean_text(data.get("phone_number"), 20)
    if phone and not re.fullmatch(r"09\d{9}", phone):
        raise HTTPException(status_code=400, detail="شماره موبایل باید ۱۱ رقم و با ۰۹ شروع شود.")

    with get_conn() as conn:
        conn.execute(
            """
            INSERT INTO users (id, google_sub, email, full_name, phone_number, updated_at)
            VALUES (?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
            ON CONFLICT(id) DO UPDATE SET
                google_sub = COALESCE(excluded.google_sub, users.google_sub),
                email = COALESCE(excluded.email, users.email),
                full_name = excluded.full_name,
                phone_number = excluded.phone_number,
                updated_at = CURRENT_TIMESTAMP;
            """,
            (user_id, google_sub, email, full_name, phone),
        )
        conn.commit()

    return {"ok": True, "user_id": user_id, "full_name": full_name}


@app.post("/vehicles/sync")
async def sync_vehicles(request: Request) -> Dict[str, Any]:
    data = await request.json()
    vehicles = data.get("vehicles")
    if not isinstance(vehicles, list):
        raise HTTPException(status_code=400, detail="آرایه vehicles معتبر نیست.")

    synced_count = 0
    with get_conn() as conn:
        for v in vehicles:
            if not isinstance(v, dict):
                continue
            client_id = clean_text(v.get("client_id"), 100)
            user_id = clean_text(v.get("user_id"), 120)
            brand = clean_text(v.get("brand"), 60)
            model = clean_text(v.get("model"), 80)
            if not client_id or not user_id or not brand or not model:
                continue

            # اطمینان از وجود کاربر پیش از ثبت خودرو
            conn.execute(
                """
                INSERT OR IGNORE INTO users (id, full_name, updated_at)
                VALUES (?, 'کاربر رخش‌یار', CURRENT_TIMESTAMP);
                """,
                (user_id,),
            )

            engine_type = clean_text(v.get("engine_type"), 60)
            production_year = clean_int(v.get("production_year"), 1350, 2030, None)
            mileage_km = clean_int(v.get("mileage_km"), 0, 5000000, 0)
            technical_notes = clean_text(v.get("technical_notes"), 1500)
            updated_at = clean_text(v.get("updated_at"), 60) or "2026-12-08T00:00:00Z"

            conn.execute(
                """
                INSERT INTO vehicles (
                    client_id, user_id, brand, model, engine_type,
                    production_year, mileage_km, technical_notes, updated_at
                )
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
                ON CONFLICT(client_id) DO UPDATE SET
                    brand = excluded.brand,
                    model = excluded.model,
                    engine_type = excluded.engine_type,
                    production_year = excluded.production_year,
                    mileage_km = excluded.mileage_km,
                    technical_notes = excluded.technical_notes,
                    updated_at = excluded.updated_at
                WHERE excluded.updated_at >= vehicles.updated_at;
                """,
                (
                    client_id,
                    user_id,
                    brand,
                    model,
                    engine_type,
                    production_year,
                    mileage_km,
                    technical_notes,
                    updated_at,
                ),
            )
            synced_count += 1
        conn.commit()

    return {"ok": True, "synced": synced_count}


@app.get("/vehicles/{user_id}")
def list_vehicles(user_id: str) -> Dict[str, Any]:
    clean_uid = clean_text(user_id, 120)
    with get_conn() as conn:
        rows = conn.execute(
            """
            SELECT client_id, user_id, brand, model, engine_type,
                   production_year, mileage_km, technical_notes, updated_at
            FROM vehicles
            WHERE user_id = ?
            ORDER BY updated_at DESC;
            """,
            (clean_uid,),
        ).fetchall()

    return {"vehicles": [dict(row) for row in rows]}