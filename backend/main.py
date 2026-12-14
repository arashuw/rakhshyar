import hashlib
import json
import logging
import os
import secrets
import sqlite3
import time
import urllib.error
import urllib.request
from contextlib import contextmanager
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Literal, Optional

from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from google.auth.transport import requests as google_requests
from google.oauth2 import id_token
from pydantic import AliasChoices, BaseModel, Field

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("rakhshyar.backend")

BASE_DIR = Path(__file__).resolve().parent
for env_file in (
    BASE_DIR / ".env",
    BASE_DIR.parent / ".env",
    BASE_DIR.parent / ".env.local",
):
    if env_file.exists():
        load_dotenv(env_file, override=True)

DB_PATH = BASE_DIR / "rakhshyar.db"

OTP_TTL_SECONDS = int(os.getenv("OTP_TTL_SECONDS", "300"))
OTP_MAX_ATTEMPTS = int(os.getenv("OTP_MAX_ATTEMPTS", "5"))
SMS_WEBHOOK_URL = os.getenv("SMS_WEBHOOK_URL", "").strip()
SMS_API_KEY = os.getenv("SMS_API_KEY", "").strip()
GOOGLE_CLIENT_ID = (
    os.getenv("GOOGLE_CLIENT_ID") or os.getenv("VITE_GOOGLE_CLIENT_ID") or ""
).strip()


def utc_now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def hash_otp_code(phone_number: str, code: str) -> str:
    payload = f"{phone_number}:{code}".encode("utf-8")
    return hashlib.sha256(payload).hexdigest()


def send_otp_message(phone_number: str, code: str) -> None:
    if SMS_WEBHOOK_URL:
        body = json.dumps({"phone_number": phone_number, "code": code}).encode("utf-8")
        headers = {"Content-Type": "application/json"}
        if SMS_API_KEY:
            headers["Authorization"] = f"Bearer {SMS_API_KEY}"
        req = urllib.request.Request(
            SMS_WEBHOOK_URL,
            data=body,
            headers=headers,
            method="POST",
        )
        try:
            with urllib.request.urlopen(req, timeout=8) as resp:
                if resp.status >= 400:
                    raise RuntimeError(f"SMS provider status {resp.status}")
            return
        except (urllib.error.URLError, TimeoutError, RuntimeError) as exc:
            logger.error("Failed to send OTP via webhook for %s: %s", phone_number, exc)
            raise HTTPException(
                status_code=502,
                detail="ارسال پیامک کد تایید با خطا مواجه شد.",
            ) from exc

    logger.warning("[OTP DEV] Phone=%s | Code=%s (expires in %ss)", phone_number, code, OTP_TTL_SECONDS)


@contextmanager
def get_conn():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON;")
    try:
        yield conn
        conn.commit()
    except Exception:
        conn.rollback()
        raise
    finally:
        conn.close()


def init_db() -> None:
    with get_conn() as conn:
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS users (
                id TEXT PRIMARY KEY,
                full_name TEXT NOT NULL,
                phone_number TEXT,
                email TEXT,
                has_vehicle INTEGER NOT NULL DEFAULT 0,
                updated_at TEXT NOT NULL
            );
            """
        )
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS vehicles (
                client_id TEXT PRIMARY KEY,
                user_id TEXT NOT NULL,
                brand TEXT NOT NULL,
                model_name TEXT NOT NULL,
                nickname TEXT,
                year_label TEXT,
                current_km INTEGER NOT NULL DEFAULT 0,
                monthly_km_estimate INTEGER NOT NULL DEFAULT 2000,
                sync_status TEXT NOT NULL DEFAULT 'synced',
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
                title TEXT NOT NULL,
                category TEXT NOT NULL,
                date_label TEXT NOT NULL,
                km_at_service INTEGER NOT NULL DEFAULT 0,
                cost_toman INTEGER NOT NULL DEFAULT 0,
                notes TEXT,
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
                vehicle_id TEXT,
                title TEXT NOT NULL,
                severity TEXT NOT NULL,
                date_label TEXT NOT NULL,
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
                expiry_date TEXT NOT NULL,
                provider_or_ref TEXT,
                cost_toman INTEGER NOT NULL DEFAULT 0,
                notes TEXT,
                updated_at TEXT NOT NULL,
                FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
            );
            """
        )
        try:
            conn.execute(
                "ALTER TABLE vehicle_documents ADD COLUMN cost_toman INTEGER NOT NULL DEFAULT 0;"
            )
        except sqlite3.OperationalError:
            pass  # ستون از قبل وجود دارد
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS otp_challenges (
                phone_number TEXT PRIMARY KEY,
                code_hash TEXT NOT NULL,
                expires_at REAL NOT NULL,
                attempts INTEGER NOT NULL DEFAULT 0
            );
            """
        )


class OtpRequestPayload(BaseModel):
    phone_number: str = Field(..., min_length=11, max_length=15)


class OtpVerifyPayload(BaseModel):
    phone_number: str = Field(..., min_length=11, max_length=15)
    code: str = Field(..., min_length=4, max_length=8)


class GoogleAuthPayload(BaseModel):
    credential: str = Field(..., min_length=10)


class UserProfilePayload(BaseModel):
    id: str = Field(..., min_length=1)
    full_name: str = Field(..., min_length=1)
    phone_number: Optional[str] = None
    email: Optional[str] = None
    has_vehicle: bool = False
    updated_at: Optional[str] = None


class VehicleItemPayload(BaseModel):
    client_id: str = Field(..., min_length=1)
    user_id: Optional[str] = None
    brand: str = Field(..., min_length=1)
    model_name: str = Field(
        default="",
        validation_alias=AliasChoices("model_name", "model"),
    )
    nickname: Optional[str] = None
    year_label: Optional[str] = None
    current_km: int = Field(
        default=0,
        validation_alias=AliasChoices("current_km", "mileage_km"),
    )
    monthly_km_estimate: int = 2000
    sync_status: Literal["pending", "synced"] = "synced"
    updated_at: Optional[str] = None


class VehiclesSyncRequest(BaseModel):
    user_id: Optional[str] = None
    vehicles: list[VehicleItemPayload] = Field(default_factory=list)


class ServiceRecordPayload(BaseModel):
    id: str = Field(..., min_length=1)
    vehicle_id: str = Field(..., min_length=1)
    title: str = Field(..., min_length=1)
    category: str = Field(..., min_length=1)
    date_label: str = Field(..., min_length=1)
    km_at_service: int = 0
    cost_toman: int = 0
    notes: Optional[str] = None
    updated_at: Optional[str] = None


class SymptomLogPayload(BaseModel):
    id: str = Field(..., min_length=1)
    vehicle_id: Optional[str] = None
    title: str = Field(..., min_length=1)
    severity: str = Field(..., min_length=1)
    date_label: str = Field(..., min_length=1)
    notes: Optional[str] = None
    updated_at: Optional[str] = None


class VehicleDocumentPayload(BaseModel):
    id: str = Field(..., min_length=1)
    vehicle_id: str = Field(..., min_length=1)
    doc_type: str = Field(..., min_length=1)
    title: str = Field(..., min_length=1)
    expiry_date: str = Field(..., min_length=1)
    provider_or_ref: Optional[str] = None
    cost_toman: int = 0
    notes: Optional[str] = None
    updated_at: Optional[str] = None


class CompanionSyncRequest(BaseModel):
    user_id: str = Field(..., min_length=1)
    service_records: list[ServiceRecordPayload] = Field(default_factory=list)
    symptom_logs: list[SymptomLogPayload] = Field(default_factory=list)
    vehicle_documents: list[VehicleDocumentPayload] = Field(default_factory=list)


app = FastAPI(title="Rakhshyar Companion API", version="0.5.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "https://rakhshyar.ir",
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.on_event("startup")
def on_startup() -> None:
    init_db()


def normalize_phone(raw: str) -> str:
    persian_map = str.maketrans("۰۱۲۳۴۵۶۷۸۹٠١٢٣٤٥٦٧٨٩", "01234567890123456789")
    digits = "".join(ch for ch in raw.translate(persian_map) if ch.isdigit())
    if len(digits) != 11 or not digits.startswith("09"):
        raise HTTPException(status_code=400, detail="شماره موبایل معتبر وارد کنید.")
    return digits


def normalize_code(raw: str) -> str:
    persian_map = str.maketrans("۰۱۲۳۴۵۶۷۸۹٠١٢٣٤٥٦٧٨٩", "01234567890123456789")
    return "".join(ch for ch in raw.translate(persian_map) if ch.isdigit())


def clean_email(raw_email: Optional[str], user_id: str) -> Optional[str]:
    if raw_email:
        val = raw_email.strip().lower()
        if val.startswith("google:"):
            val = val.replace("google:", "", 1)
        return val or None
    if user_id.startswith("google:"):
        return user_id.replace("google:", "", 1).strip().lower() or None
    return None


def ensure_user_exists(conn: sqlite3.Connection, user_id: str, now_iso: str) -> None:
    conn.execute(
        """
        INSERT INTO users (id, full_name, phone_number, email, has_vehicle, updated_at)
        VALUES (?, ?, ?, ?, 0, ?)
        ON CONFLICT(id) DO NOTHING;
        """,
        (
            user_id,
            "کاربر رخش‌نیک",
            user_id if user_id.startswith("09") else None,
            clean_email(None, user_id),
            now_iso,
        ),
    )


def upsert_vehicle_row(
    conn: sqlite3.Connection,
    item: VehicleItemPayload,
    fallback_user_id: Optional[str],
) -> Optional[str]:
    effective_user_id = (item.user_id or fallback_user_id or "").strip()
    if not effective_user_id:
        return None

    incoming_updated = item.updated_at or utc_now_iso()
    ensure_user_exists(conn, effective_user_id, incoming_updated)

    resolved_model_name = (item.model_name or item.brand or "").strip()

    existing = conn.execute(
        "SELECT updated_at FROM vehicles WHERE client_id = ?;",
        (item.client_id,),
    ).fetchone()

    if existing and existing["updated_at"] and existing["updated_at"] > incoming_updated:
        return effective_user_id

    conn.execute(
        """
        INSERT INTO vehicles (
            client_id, user_id, brand, model_name, nickname, year_label,
            current_km, monthly_km_estimate, sync_status, updated_at
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'synced', ?)
        ON CONFLICT(client_id) DO UPDATE SET
            user_id = excluded.user_id,
            brand = excluded.brand,
            model_name = excluded.model_name,
            nickname = excluded.nickname,
            year_label = excluded.year_label,
            current_km = excluded.current_km,
            monthly_km_estimate = excluded.monthly_km_estimate,
            sync_status = 'synced',
            updated_at = excluded.updated_at;
        """,
        (
            item.client_id,
            effective_user_id,
            item.brand,
            resolved_model_name,
            item.nickname,
            item.year_label,
            item.current_km,
            item.monthly_km_estimate,
            incoming_updated,
        ),
    )
    return effective_user_id


@app.get("/health")
def health_check() -> dict[str, Any]:
    with get_conn() as conn:
        conn.execute("SELECT 1;")
    return {
        "status": "ok",
        "database": "sqlite_local",
        "google_auth_configured": bool(GOOGLE_CLIENT_ID),
    }


@app.post("/auth/otp/request")
def request_otp(payload: OtpRequestPayload) -> dict[str, Any]:
    phone = normalize_phone(payload.phone_number)
    code = f"{secrets.randbelow(900000) + 100000:06d}"
    expires_at = time.time() + OTP_TTL_SECONDS
    code_hash = hash_otp_code(phone, code)

    with get_conn() as conn:
        conn.execute(
            """
            INSERT INTO otp_challenges (phone_number, code_hash, expires_at, attempts)
            VALUES (?, ?, ?, 0)
            ON CONFLICT(phone_number) DO UPDATE SET
                code_hash = excluded.code_hash,
                expires_at = excluded.expires_at,
                attempts = 0;
            """,
            (phone, code_hash, expires_at),
        )

    send_otp_message(phone, code)
    return {"ok": True, "expires_in": OTP_TTL_SECONDS}


@app.post("/auth/otp/verify")
def verify_otp(payload: OtpVerifyPayload) -> dict[str, Any]:
    phone = normalize_phone(payload.phone_number)
    code = normalize_code(payload.code)
    if len(code) != 6:
        raise HTTPException(status_code=400, detail="کد تایید ۶ رقمی را وارد کنید.")

    now_ts = time.time()
    with get_conn() as conn:
        row = conn.execute(
            "SELECT phone_number, code_hash, expires_at, attempts FROM otp_challenges WHERE phone_number = ?;",
            (phone,),
        ).fetchone()

        if not row or now_ts > float(row["expires_at"]):
            if row:
                conn.execute("DELETE FROM otp_challenges WHERE phone_number = ?;", (phone,))
            raise HTTPException(
                status_code=400,
                detail="کد تایید منقضی شده یا نامعتبر است. مجدداً درخواست دهید.",
            )

        attempts = int(row["attempts"])
        if attempts >= OTP_MAX_ATTEMPTS:
            raise HTTPException(
                status_code=429,
                detail="تعداد تلاش‌های مجاز به پایان رسید. کد جدید دریافت کنید.",
            )

        expected_hash = hash_otp_code(phone, code)
        if not secrets.compare_digest(str(row["code_hash"]), expected_hash):
            conn.execute(
                "UPDATE otp_challenges SET attempts = attempts + 1 WHERE phone_number = ?;",
                (phone,),
            )
            raise HTTPException(status_code=400, detail="کد تایید اشتباه است.")

        conn.execute("DELETE FROM otp_challenges WHERE phone_number = ?;", (phone,))

    return {"ok": True, "verified": True}


@app.post("/auth/google")
def auth_google(payload: GoogleAuthPayload) -> dict[str, Any]:
    token = payload.credential.strip()
    if not token:
        raise HTTPException(status_code=400, detail="توکن گوگل ارسال نشده است.")

    if not GOOGLE_CLIENT_ID:
        raise HTTPException(
            status_code=500,
            detail="GOOGLE_CLIENT_ID در فایل backend/.env تنظیم نشده است.",
        )

    try:
        id_info = id_token.verify_oauth2_token(
            token,
            google_requests.Request(),
            GOOGLE_CLIENT_ID,
        )
    except Exception:
        raise HTTPException(status_code=401, detail="توکن گوگل معتبر نیست.")

    email = (id_info.get("email") or "").strip().lower()
    if not email:
        raise HTTPException(status_code=400, detail="ایمیل حساب گوگل یافت نشد.")

    google_name = (id_info.get("name") or "").strip()
    user_id = f"google:{email}"
    now_iso = utc_now_iso()

    with get_conn() as conn:
        existing = conn.execute(
            "SELECT id, full_name, has_vehicle FROM users WHERE id = ?;",
            (user_id,),
        ).fetchone()

        if existing:
            conn.execute(
                """
                UPDATE users
                SET email = ?, updated_at = ?
                WHERE id = ?;
                """,
                (email, now_iso, user_id),
            )
            effective_name = existing["full_name"] or google_name or "کاربر رخش‌نیک"
        else:
            effective_name = google_name or "کاربر رخش‌نیک"
            conn.execute(
                """
                INSERT INTO users (id, full_name, phone_number, email, has_vehicle, updated_at)
                VALUES (?, ?, NULL, ?, 0, ?);
                """,
                (user_id, effective_name, email, now_iso),
            )

        user_row = conn.execute("SELECT * FROM users WHERE id = ?;", (user_id,)).fetchone()

    return {
        "ok": True,
        "verified": True,
        "user": dict(user_row),
    }


@app.post("/users/profile")
def upsert_user_profile(payload: UserProfilePayload) -> dict[str, Any]:
    updated_at = payload.updated_at or utc_now_iso()
    normalized_email = clean_email(payload.email, payload.id)

    with get_conn() as conn:
        existing = conn.execute(
            "SELECT updated_at FROM users WHERE id = ?;",
            (payload.id,),
        ).fetchone()

        if existing and existing["updated_at"] and existing["updated_at"] > updated_at:
            row = conn.execute("SELECT * FROM users WHERE id = ?;", (payload.id,)).fetchone()
            return {"ok": True, "user": dict(row)}

        conn.execute(
            """
            INSERT INTO users (id, full_name, phone_number, email, has_vehicle, updated_at)
            VALUES (?, ?, ?, ?, ?, ?)
            ON CONFLICT(id) DO UPDATE SET
                full_name = excluded.full_name,
                phone_number = COALESCE(excluded.phone_number, users.phone_number),
                email = COALESCE(excluded.email, users.email),
                has_vehicle = excluded.has_vehicle,
                updated_at = excluded.updated_at;
            """,
            (
                payload.id,
                payload.full_name,
                payload.phone_number,
                normalized_email,
                1 if payload.has_vehicle else 0,
                updated_at,
            ),
        )
        row = conn.execute("SELECT * FROM users WHERE id = ?;", (payload.id,)).fetchone()

    return {"ok": True, "user": dict(row)}


@app.post("/vehicles/sync")
def sync_vehicles(payload: VehiclesSyncRequest) -> dict[str, Any]:
    touched_users: set[str] = set()
    if payload.user_id and payload.user_id.strip():
        touched_users.add(payload.user_id.strip())

    with get_conn() as conn:
        for uid in touched_users:
            ensure_user_exists(conn, uid, utc_now_iso())

        for item in payload.vehicles:
            effective_uid = upsert_vehicle_row(conn, item, payload.user_id)
            if effective_uid:
                touched_users.add(effective_uid)

        rows: list[sqlite3.Row] = []
        for uid in touched_users:
            rows.extend(
                conn.execute(
                    "SELECT * FROM vehicles WHERE user_id = ? ORDER BY updated_at DESC;",
                    (uid,),
                ).fetchall()
            )

    return {"ok": True, "vehicles": [dict(r) for r in rows]}


@app.get("/vehicles/{user_id}")
def get_user_vehicles(user_id: str) -> dict[str, Any]:
    with get_conn() as conn:
        rows = conn.execute(
            "SELECT * FROM vehicles WHERE user_id = ? ORDER BY updated_at DESC;",
            (user_id,),
        ).fetchall()
    return {"ok": True, "vehicles": [dict(r) for r in rows]}


@app.delete("/vehicles/{client_id}")
def delete_vehicle(client_id: str) -> dict[str, Any]:
    with get_conn() as conn:
        conn.execute("DELETE FROM vehicles WHERE client_id = ?;", (client_id,))
        conn.execute("DELETE FROM service_records WHERE vehicle_id = ?;", (client_id,))
        conn.execute("DELETE FROM symptom_logs WHERE vehicle_id = ?;", (client_id,))
        conn.execute("DELETE FROM vehicle_documents WHERE vehicle_id = ?;", (client_id,))
    return {"ok": True, "deleted_client_id": client_id}


@app.post("/companion/sync")
def sync_companion_records(payload: CompanionSyncRequest) -> dict[str, Any]:
    now_iso = utc_now_iso()
    with get_conn() as conn:
        ensure_user_exists(conn, payload.user_id, now_iso)

        # حذف سرویس‌ها، یادداشت‌ها و اسنادی که کاربر پاک کرده است
        service_ids = [rec.id for rec in payload.service_records]
        if service_ids:
            placeholders = ",".join("?" for _ in service_ids)
            conn.execute(
                f"DELETE FROM service_records WHERE user_id = ? AND id NOT IN ({placeholders});",
                [payload.user_id, *service_ids],
            )
        else:
            conn.execute("DELETE FROM service_records WHERE user_id = ?;", (payload.user_id,))

        symptom_ids = [sym.id for sym in payload.symptom_logs]
        if symptom_ids:
            placeholders = ",".join("?" for _ in symptom_ids)
            conn.execute(
                f"DELETE FROM symptom_logs WHERE user_id = ? AND id NOT IN ({placeholders});",
                [payload.user_id, *symptom_ids],
            )
        else:
            conn.execute("DELETE FROM symptom_logs WHERE user_id = ?;", (payload.user_id,))

        doc_ids = [doc.id for doc in payload.vehicle_documents]
        if doc_ids:
            placeholders = ",".join("?" for _ in doc_ids)
            conn.execute(
                f"DELETE FROM vehicle_documents WHERE user_id = ? AND id NOT IN ({placeholders});",
                [payload.user_id, *doc_ids],
            )
        else:
            conn.execute("DELETE FROM vehicle_documents WHERE user_id = ?;", (payload.user_id,))

        # درج یا به‌روزرسانی رکوردهای باقی‌مانده
        for rec in payload.service_records:
            rec_updated = rec.updated_at or now_iso
            conn.execute(
                """
                INSERT INTO service_records (
                    id, user_id, vehicle_id, title, category, date_label,
                    km_at_service, cost_toman, notes, updated_at
                )
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                ON CONFLICT(id) DO UPDATE SET
                    vehicle_id = excluded.vehicle_id,
                    title = excluded.title,
                    category = excluded.category,
                    date_label = excluded.date_label,
                    km_at_service = excluded.km_at_service,
                    cost_toman = excluded.cost_toman,
                    notes = excluded.notes,
                    updated_at = excluded.updated_at;
                """,
                (
                    rec.id,
                    payload.user_id,
                    rec.vehicle_id,
                    rec.title,
                    rec.category,
                    rec.date_label,
                    rec.km_at_service,
                    rec.cost_toman,
                    rec.notes,
                    rec_updated,
                ),
            )

        for sym in payload.symptom_logs:
            sym_updated = sym.updated_at or now_iso
            conn.execute(
                """
                INSERT INTO symptom_logs (
                    id, user_id, vehicle_id, title, severity, date_label, notes, updated_at
                )
                VALUES (?, ?, ?, ?, ?, ?, ?, ?)
                ON CONFLICT(id) DO UPDATE SET
                    vehicle_id = excluded.vehicle_id,
                    title = excluded.title,
                    severity = excluded.severity,
                    date_label = excluded.date_label,
                    notes = excluded.notes,
                    updated_at = excluded.updated_at;
                """,
                (
                    sym.id,
                    payload.user_id,
                    sym.vehicle_id,
                    sym.title,
                    sym.severity,
                    sym.date_label,
                    sym.notes,
                    sym_updated,
                ),
            )

        for doc in payload.vehicle_documents:
            doc_updated = doc.updated_at or now_iso
            conn.execute(
                """
                INSERT INTO vehicle_documents (
                    id, user_id, vehicle_id, doc_type, title, expiry_date,
                    provider_or_ref, cost_toman, notes, updated_at
                )
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                ON CONFLICT(id) DO UPDATE SET
                    vehicle_id = excluded.vehicle_id,
                    doc_type = excluded.doc_type,
                    title = excluded.title,
                    expiry_date = excluded.expiry_date,
                    provider_or_ref = excluded.provider_or_ref,
                    cost_toman = excluded.cost_toman,
                    notes = excluded.notes,
                    updated_at = excluded.updated_at;
                """,
                (
                    doc.id,
                    payload.user_id,
                    doc.vehicle_id,
                    doc.doc_type,
                    doc.title,
                    doc.expiry_date,
                    doc.provider_or_ref,
                    doc.cost_toman,
                    doc.notes,
                    doc_updated,
                ),
            )

    return {"ok": True}


@app.get("/users/{user_id}/state")
def get_user_full_state(user_id: str) -> dict[str, Any]:
    with get_conn() as conn:
        user_row = conn.execute("SELECT * FROM users WHERE id = ?;", (user_id,)).fetchone()
        vehicle_rows = conn.execute(
            "SELECT * FROM vehicles WHERE user_id = ? ORDER BY updated_at DESC;",
            (user_id,),
        ).fetchall()
        service_rows = conn.execute(
            "SELECT * FROM service_records WHERE user_id = ? ORDER BY updated_at DESC;",
            (user_id,),
        ).fetchall()
        symptom_rows = conn.execute(
            "SELECT * FROM symptom_logs WHERE user_id = ? ORDER BY updated_at DESC;",
            (user_id,),
        ).fetchall()
        doc_rows = conn.execute(
            "SELECT * FROM vehicle_documents WHERE user_id = ? ORDER BY updated_at DESC;",
            (user_id,),
        ).fetchall()

    return {
        "ok": True,
        "user": dict(user_row) if user_row else None,
        "vehicles": [dict(r) for r in vehicle_rows],
        "service_records": [dict(r) for r in service_rows],
        "symptom_logs": [dict(r) for r in symptom_rows],
        "vehicle_documents": [dict(r) for r in doc_rows],
    }