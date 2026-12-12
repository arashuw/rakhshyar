import re
import sqlite3
from pathlib import Path
from typing import Any, Dict, List, Optional

from fastapi import FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware

DB_PATH = Path(__file__).resolve().parent / "rakhshyar.db"

app = FastAPI(title="Rakhshyar Local API", version="0.3.0")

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
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS service_records (
                id TEXT PRIMARY KEY,
                user_id TEXT NOT NULL,
                vehicle_id TEXT NOT NULL,
                template_id TEXT NOT NULL,
                service_title TEXT NOT NULL,
                done_at_km INTEGER DEFAULT 0,
                done_at_date TEXT NOT NULL,
                recorded_at TEXT NOT NULL,
                cost_toman INTEGER DEFAULT 0,
                note TEXT,
                updated_at TEXT NOT NULL,
                FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
            );
            """
        )
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS symptom_logs (
                id TEXT PRIMARY KEY,
                user_id TEXT NOT NULL,
                vehicle_id TEXT NOT NULL,
                title TEXT NOT NULL,
                category TEXT NOT NULL,
                km_at_log INTEGER DEFAULT 0,
                date TEXT NOT NULL,
                cost_toman INTEGER,
                notes TEXT,
                updated_at TEXT NOT NULL,
                FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
            );
            """
        )
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS vehicle_documents (
                id TEXT PRIMARY KEY,
                user_id TEXT NOT NULL,
                vehicle_id TEXT NOT NULL,
                doc_type TEXT NOT NULL,
                title TEXT NOT NULL,
                provider TEXT,
                expiry_jalali TEXT NOT NULL,
                cost_toman INTEGER,
                note TEXT,
                updated_at TEXT NOT NULL,
                FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
            );
            """
        )
        conn.commit()


def ensure_user_exists(conn: sqlite3.Connection, user_id: str) -> None:
    conn.execute(
        """
        INSERT OR IGNORE INTO users (id, full_name, updated_at)
        VALUES (?, 'کاربر رخش‌یار', CURRENT_TIMESTAMP);
        """,
        (user_id,),
    )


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

            ensure_user_exists(conn, user_id)

            engine_type = clean_text(v.get("engine_type"), 60)
            production_year = clean_int(v.get("production_year"), 1350, 2030, None)
            mileage_km = clean_int(v.get("mileage_km"), 0, 5000000, 0)
            technical_notes = clean_text(v.get("technical_notes"), 1500)
            updated_at = clean_text(v.get("updated_at"), 60) or "2026-12-12T00:00:00Z"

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
    if not clean_uid:
        raise HTTPException(status_code=400, detail="شناسه کاربر معتبر نیست.")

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


@app.post("/companion/sync")
async def sync_companion_records(request: Request) -> Dict[str, Any]:
    data = await request.json()
    user_id = clean_text(data.get("user_id"), 120)
    if not user_id:
        raise HTTPException(status_code=400, detail="شناسه کاربر الزامی است.")

    services: List[Any] = data.get("serviceRecords") if isinstance(data.get("serviceRecords"), list) else []
    symptoms: List[Any] = data.get("symptomLogs") if isinstance(data.get("symptomLogs"), list) else []
    documents: List[Any] = data.get("vehicleDocuments") if isinstance(data.get("vehicleDocuments"), list) else []

    count = 0
    with get_conn() as conn:
        ensure_user_exists(conn, user_id)

        for s in services:
            if not isinstance(s, dict):
                continue
            rec_id = clean_text(s.get("id"), 120)
            veh_id = clean_text(s.get("vehicleId"), 120)
            tpl_id = clean_text(s.get("templateId"), 120)
            title = clean_text(s.get("serviceTitle"), 140)
            done_date = clean_text(s.get("doneAtDate"), 30)
            recorded_at = clean_text(s.get("recordedAt"), 30) or done_date or "2026-12-12"
            if not rec_id or not veh_id or not tpl_id or not title or not done_date:
                continue

            done_km = clean_int(s.get("doneAtKm"), 0, 5000000, 0)
            cost = clean_int(s.get("costToman"), 0, 10000000000, 0)
            note = clean_text(s.get("note"), 1000)
            updated_at = clean_text(s.get("updatedAt"), 60) or f"{recorded_at}T00:00:00Z"

            conn.execute(
                """
                INSERT INTO service_records (
                    id, user_id, vehicle_id, template_id, service_title,
                    done_at_km, done_at_date, recorded_at, cost_toman, note, updated_at
                )
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                ON CONFLICT(id) DO UPDATE SET
                    done_at_km = excluded.done_at_km,
                    done_at_date = excluded.done_at_date,
                    cost_toman = excluded.cost_toman,
                    note = excluded.note,
                    updated_at = excluded.updated_at
                WHERE excluded.updated_at >= service_records.updated_at;
                """,
                (rec_id, user_id, veh_id, tpl_id, title, done_km, done_date, recorded_at, cost, note, updated_at),
            )
            count += 1

        for sym in symptoms:
            if not isinstance(sym, dict):
                continue
            sym_id = clean_text(sym.get("id"), 120)
            veh_id = clean_text(sym.get("vehicleId"), 120)
            title = clean_text(sym.get("title"), 160)
            category = clean_text(sym.get("category"), 80) or "عمومی"
            date_val = clean_text(sym.get("date"), 30) or "2026-12-12"
            if not sym_id or not veh_id or not title:
                continue

            km_val = clean_int(sym.get("kmAtLog"), 0, 5000000, 0)
            cost_val = clean_int(sym.get("costToman"), 0, 10000000000, None)
            notes_val = clean_text(sym.get("notes"), 2000)
            updated_at = clean_text(sym.get("updatedAt"), 60) or f"{date_val}T00:00:00Z"

            conn.execute(
                """
                INSERT INTO symptom_logs (
                    id, user_id, vehicle_id, title, category,
                    km_at_log, date, cost_toman, notes, updated_at
                )
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                ON CONFLICT(id) DO UPDATE SET
                    title = excluded.title,
                    category = excluded.category,
                    km_at_log = excluded.km_at_log,
                    cost_toman = excluded.cost_toman,
                    notes = excluded.notes,
                    updated_at = excluded.updated_at
                WHERE excluded.updated_at >= symptom_logs.updated_at;
                """,
                (sym_id, user_id, veh_id, title, category, km_val, date_val, cost_val, notes_val, updated_at),
            )
            count += 1

        for doc in documents:
            if not isinstance(doc, dict):
                continue
            doc_id = clean_text(doc.get("id"), 120)
            veh_id = clean_text(doc.get("vehicleId"), 120)
            doc_type = clean_text(doc.get("docType"), 40) or "other"
            title = clean_text(doc.get("title"), 160)
            expiry = clean_text(doc.get("expiryJalali"), 30)
            if not doc_id or not veh_id or not title or not expiry:
                continue

            provider = clean_text(doc.get("provider"), 120)
            cost_val = clean_int(doc.get("costToman"), 0, 10000000000, None)
            note_val = clean_text(doc.get("note"), 1000)
            updated_at = clean_text(doc.get("updatedAt"), 60) or "2026-12-12T00:00:00Z"

            conn.execute(
                """
                INSERT INTO vehicle_documents (
                    id, user_id, vehicle_id, doc_type, title,
                    provider, expiry_jalali, cost_toman, note, updated_at
                )
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                ON CONFLICT(id) DO UPDATE SET
                    doc_type = excluded.doc_type,
                    title = excluded.title,
                    provider = excluded.provider,
                    expiry_jalali = excluded.expiry_jalali,
                    cost_toman = excluded.cost_toman,
                    note = excluded.note,
                    updated_at = excluded.updated_at
                WHERE excluded.updated_at >= vehicle_documents.updated_at;
                """,
                (doc_id, user_id, veh_id, doc_type, title, provider, expiry, cost_val, note_val, updated_at),
            )
            count += 1

        conn.commit()

    return {"ok": True, "synced": count}


@app.get("/users/{user_id}/state")
def get_user_state(user_id: str) -> Dict[str, Any]:
    clean_uid = clean_text(user_id, 120)
    if not clean_uid:
        raise HTTPException(status_code=400, detail="شناسه کاربر معتبر نیست.")

    with get_conn() as conn:
        user_row = conn.execute(
            """
            SELECT id, email, full_name, phone_number, updated_at
            FROM users
            WHERE id = ?;
            """,
            (clean_uid,),
        ).fetchone()

        vehicles_rows = conn.execute(
            """
            SELECT client_id, user_id, brand, model, engine_type,
                   production_year, mileage_km, technical_notes, updated_at
            FROM vehicles
            WHERE user_id = ?
            ORDER BY updated_at DESC;
            """,
            (clean_uid,),
        ).fetchall()

        services_rows = conn.execute(
            """
            SELECT id, vehicle_id, template_id, service_title, done_at_km,
                   done_at_date, recorded_at, cost_toman, note, updated_at
            FROM service_records
            WHERE user_id = ?
            ORDER BY recorded_at DESC;
            """,
            (clean_uid,),
        ).fetchall()

        symptoms_rows = conn.execute(
            """
            SELECT id, vehicle_id, title, category, km_at_log,
                   date, cost_toman, notes, updated_at
            FROM symptom_logs
            WHERE user_id = ?
            ORDER BY date DESC;
            """,
            (clean_uid,),
        ).fetchall()

        docs_rows = conn.execute(
            """
            SELECT id, vehicle_id, doc_type, title, provider,
                   expiry_jalali, cost_toman, note, updated_at
            FROM vehicle_documents
            WHERE user_id = ?
            ORDER BY id DESC;
            """,
            (clean_uid,),
        ).fetchall()

    return {
        "user": dict(user_row) if user_row else None,
        "vehicles": [dict(r) for r in vehicles_rows],
        "serviceRecords": [dict(r) for r in services_rows],
        "symptomLogs": [dict(r) for r in symptoms_rows],
        "vehicleDocuments": [dict(r) for r in docs_rows],
    }