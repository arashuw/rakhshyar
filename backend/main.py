import hashlib
import hmac
import json
import logging
import os
import secrets
import sqlite3
import time
import urllib.error
import urllib.request
from contextlib import asynccontextmanager, contextmanager
from datetime import datetime, timedelta, timezone
from pathlib import Path
from typing import Any, Literal, Optional

import jwt
from dotenv import load_dotenv
from fastapi import Depends, FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from google.auth.transport import requests as google_requests
from google.oauth2 import id_token
from pydantic import AliasChoices, BaseModel, Field

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("rakhshyar.backend")

BASE_DIR = Path(__file__).resolve().parent
for env_file in (
    BASE_DIR / ".env",
    BASE_DIR.parent / ".env",
):
    if env_file.exists():
        # override=False تا متغیرهای محیطی واقعی سرور بازنویسی نشوند
        load_dotenv(env_file, override=False)

DB_PATH = BASE_DIR / "rakhshyar.db"

ENVIRONMENT = os.getenv("ENVIRONMENT", "development").strip().lower()
IS_PRODUCTION = ENVIRONMENT == "production"

JWT_SECRET_ENV = os.getenv("JWT_SECRET", "").strip()
_EPHEMERAL_DEV_SECRET = secrets.token_urlsafe(48)
JWT_ALGORITHM = "HS256"
JWT_EXPIRE_MINUTES = int(os.getenv("JWT_EXPIRE_MINUTES", str(60 * 24 * 90)))

OTP_TTL_SECONDS = int(os.getenv("OTP_TTL_SECONDS", "300"))
OTP_MAX_ATTEMPTS = int(os.getenv("OTP_MAX_ATTEMPTS", "5"))
OTP_COOLDOWN_SECONDS = int(os.getenv("OTP_COOLDOWN_SECONDS", "60"))
OTP_MAX_PER_PHONE_HOUR = int(os.getenv("OTP_MAX_PER_PHONE_HOUR", "5"))
OTP_MAX_PER_PHONE_DAY = int(os.getenv("OTP_MAX_PER_PHONE_DAY", "10"))
OTP_MAX_PER_IP_HOUR = int(os.getenv("OTP_MAX_PER_IP_HOUR", "15"))
OTP_PEPPER_ENV = os.getenv("OTP_PEPPER", "").strip()

TRUST_PROXY_HEADERS = os.getenv("TRUST_PROXY_HEADERS", "false").strip().lower() == "true"
ALLOW_DEV_OTP_LOG = (
    not IS_PRODUCTION
    and os.getenv("ALLOW_DEV_OTP_LOG", "true").strip().lower() == "true"
)

MELIPAYAMAK_URL = os.getenv(
    "MELIPAYAMAK_URL",
    "https://rest.payamak-panel.com/api/SendSMS/BaseServiceNumber",
).strip()
MELIPAYAMAK_USERNAME = os.getenv("MELIPAYAMAK_USERNAME", "").strip()
MELIPAYAMAK_API_KEY = (
    os.getenv("MELIPAYAMAK_API_KEY") or os.getenv("SMS_API_KEY") or ""
).strip()
MELIPAYAMAK_BODY_ID = os.getenv("MELIPAYAMAK_BODY_ID", "").strip()
SMS_TIMEOUT_SECONDS = int(os.getenv("SMS_TIMEOUT_SECONDS", "10"))

SMS_CONFIGURED = bool(
    MELIPAYAMAK_URL
    and MELIPAYAMAK_USERNAME
    and MELIPAYAMAK_API_KEY
    and MELIPAYAMAK_BODY_ID
)

GOOGLE_CLIENT_ID = (
    os.getenv("GOOGLE_CLIENT_ID") or os.getenv("VITE_GOOGLE_CLIENT_ID") or ""
).strip()

raw_origins = os.getenv(
    "CORS_ORIGINS",
    "https://rakhshyar.ir,https://www.rakhshyar.ir,http://localhost:5173,http://127.0.0.1:5173",
)
CORS_ORIGINS = [origin.strip() for origin in raw_origins.split(",") if origin.strip()]

bearer_scheme = HTTPBearer(auto_error=False)


def get_jwt_secret() -> str:
    if JWT_SECRET_ENV:
        return JWT_SECRET_ENV
    if IS_PRODUCTION:
        raise RuntimeError("JWT_SECRET در محیط production الزامی است.")
    return _EPHEMERAL_DEV_SECRET


def get_otp_pepper() -> str:
    return OTP_PEPPER_ENV or get_jwt_secret()


def utc_now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def create_access_token(user_id: str) -> str:
    now = datetime.now(timezone.utc)
    expires_at_dt = now + timedelta(minutes=JWT_EXPIRE_MINUTES)
    jti = secrets.token_urlsafe(24)
    now_ts = now.timestamp()
    expires_ts = expires_at_dt.timestamp()

    with get_conn() as conn:
        conn.execute(
            "DELETE FROM user_sessions WHERE expires_at < ?;",
            (now_ts,),
        )
        conn.execute(
            """
            INSERT INTO user_sessions (jti, user_id, created_at, expires_at, revoked_at)
            VALUES (?, ?, ?, ?, NULL);
            """,
            (jti, user_id, now_ts, expires_ts),
        )

    payload = {
        "sub": user_id,
        "jti": jti,
        "iat": now,
        "exp": expires_at_dt,
    }
    return jwt.encode(payload, get_jwt_secret(), algorithm=JWT_ALGORITHM)


def get_current_session(
    credentials: Optional[HTTPAuthorizationCredentials] = Depends(bearer_scheme),
) -> tuple[str, str]:
    if not credentials or credentials.scheme.lower() != "bearer" or not credentials.credentials:
        raise HTTPException(
            status_code=401,
            detail="برای انجام این عملیات ابتدا وارد حساب کاربری شوید.",
            headers={"WWW-Authenticate": "Bearer"},
        )
    try:
        payload = jwt.decode(
            credentials.credentials,
            get_jwt_secret(),
            algorithms=[JWT_ALGORITHM],
            options={"require": ["sub", "jti", "exp", "iat"]},
        )
    except jwt.ExpiredSignatureError:
        raise HTTPException(
            status_code=401,
            detail="نشست کاربری منقضی شده است. لطفاً دوباره وارد شوید.",
            headers={"WWW-Authenticate": "Bearer"},
        )
    except jwt.InvalidTokenError:
        raise HTTPException(
            status_code=401,
            detail="توکن احراز هویت نامعتبر است.",
            headers={"WWW-Authenticate": "Bearer"},
        )

    user_id = str(payload.get("sub") or "").strip()
    jti = str(payload.get("jti") or "").strip()
    if not user_id or not jti:
        raise HTTPException(
            status_code=401,
            detail="توکن احراز هویت نامعتبر است.",
            headers={"WWW-Authenticate": "Bearer"},
        )

    now_ts = time.time()
    with get_conn() as conn:
        session_row = conn.execute(
            """
            SELECT user_id, expires_at, revoked_at
            FROM user_sessions
            WHERE jti = ?;
            """,
            (jti,),
        ).fetchone()

    if (
        not session_row
        or session_row["user_id"] != user_id
        or session_row["revoked_at"] is not None
        or float(session_row["expires_at"]) <= now_ts
    ):
        raise HTTPException(
            status_code=401,
            detail="نشست کاربری منقضی شده یا از حساب خارج شده‌اید. لطفاً دوباره وارد شوید.",
            headers={"WWW-Authenticate": "Bearer"},
        )

    return user_id, jti


def get_current_user_id(
    session: tuple[str, str] = Depends(get_current_session),
) -> str:
    return session[0]


def get_client_ip(request: Request) -> str:
    if TRUST_PROXY_HEADERS:
        forwarded = (request.headers.get("x-forwarded-for") or "").strip()
        if forwarded:
            return forwarded.split(",")[0].strip()
    return request.client.host if request.client else "unknown"


def hash_otp_code(phone_number: str, code: str) -> str:
    key = get_otp_pepper().encode("utf-8")
    message = f"{phone_number}:{code}".encode("utf-8")
    return hmac.new(key, message, hashlib.sha256).hexdigest()


def send_otp_message(phone_number: str, code: str) -> None:
    if SMS_CONFIGURED:
        try:
            body_id = int(MELIPAYAMAK_BODY_ID)
        except ValueError as exc:
            logger.error("Invalid MELIPAYAMAK_BODY_ID: must be an integer.")
            raise HTTPException(
                status_code=500,
                detail="کد الگوی پیامک (bodyId) در تنظیمات سرور نامعتبر است.",
            ) from exc

        payload = {
            "username": MELIPAYAMAK_USERNAME,
            "password": MELIPAYAMAK_API_KEY,
            "to": phone_number,
            "text": str(code),
            "bodyId": body_id,
        }
        body = json.dumps(payload).encode("utf-8")
        headers = {
            "Content-Type": "application/json",
            "Accept": "application/json",
        }
        req = urllib.request.Request(
            MELIPAYAMAK_URL,
            data=body,
            headers=headers,
            method="POST",
        )
        try:
            with urllib.request.urlopen(req, timeout=SMS_TIMEOUT_SECONDS) as resp:
                raw_resp = resp.read().decode("utf-8", errors="replace")
                if resp.status >= 400:
                    logger.error(
                        "MeliPayamak HTTP %s for %s: %s",
                        resp.status,
                        phone_number,
                        raw_resp[:300],
                    )
                    raise RuntimeError(f"HTTP {resp.status}")

            data = json.loads(raw_resp)
            if not isinstance(data, dict):
                raise RuntimeError("Unexpected JSON response type from MeliPayamak")

            ret_status = str(data.get("RetStatus", "")).strip()
            value = str(data.get("Value", "")).strip()
            str_ret_status = str(data.get("StrRetStatus", "")).strip()

            if ret_status == "1" and value.isdigit() and len(value) > 15:
                logger.info(
                    "OTP SMS sent via MeliPayamak to %s (recID=%s)",
                    phone_number,
                    value,
                )
                return

            logger.error(
                "MeliPayamak rejected OTP for %s | RetStatus=%s | StrRetStatus=%s | Value=%s",
                phone_number,
                ret_status,
                str_ret_status,
                value,
            )
            raise RuntimeError(f"Value={value} StrRetStatus={str_ret_status}")
        except urllib.error.HTTPError as exc:
            err_body = exc.read().decode("utf-8", errors="replace")
            logger.error(
                "MeliPayamak HTTPError %s for %s: %s",
                exc.code,
                phone_number,
                err_body[:300],
            )
            raise HTTPException(
                status_code=502,
                detail="ارسال پیامک کد تایید با خطا مواجه شد.",
            ) from exc
        except (urllib.error.URLError, TimeoutError, RuntimeError, ValueError) as exc:
            logger.error("Failed to send OTP via MeliPayamak for %s: %s", phone_number, exc)
            raise HTTPException(
                status_code=502,
                detail="ارسال پیامک کد تایید با خطا مواجه شد.",
            ) from exc

    if ALLOW_DEV_OTP_LOG:
        logger.warning(
            "[OTP DEV] Phone=%s | Code=%s (expires in %ss)",
            phone_number,
            code,
            OTP_TTL_SECONDS,
        )
        return

    raise HTTPException(
        status_code=503,
        detail="سرویس ارسال پیامک هنوز پیکربندی نشده است.",
    )


@contextmanager
def get_conn(immediate: bool = False):
    conn = sqlite3.connect(
        DB_PATH,
        timeout=10.0,
        isolation_level=None if immediate else "",
    )
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON;")
    conn.execute("PRAGMA busy_timeout = 5000;")
    if immediate:
        conn.execute("BEGIN IMMEDIATE;")
    try:
        yield conn
        if immediate:
            if conn.in_transaction:
                conn.execute("COMMIT;")
        else:
            conn.commit()
    except Exception:
        if immediate:
            if conn.in_transaction:
                conn.execute("ROLLBACK;")
        else:
            conn.rollback()
        raise
    finally:
        conn.close()


def init_db() -> None:
    wal_conn = sqlite3.connect(DB_PATH, timeout=10.0)
    try:
        wal_conn.execute("PRAGMA journal_mode = WAL;")
    finally:
        wal_conn.close()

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
            CREATE TABLE IF NOT EXISTS user_sessions (
                jti TEXT PRIMARY KEY,
                user_id TEXT NOT NULL,
                created_at REAL NOT NULL,
                expires_at REAL NOT NULL,
                revoked_at REAL,
                FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
            );
            """
        )
        conn.execute(
            "CREATE INDEX IF NOT EXISTS idx_user_sessions_user_id ON user_sessions(user_id);"
        )
        conn.execute(
            "CREATE INDEX IF NOT EXISTS idx_user_sessions_expires_at ON user_sessions(expires_at);"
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
            pass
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
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS otp_send_events (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                phone_number TEXT NOT NULL,
                ip_address TEXT NOT NULL,
                created_at REAL NOT NULL
            );
            """
        )
        conn.execute(
            "CREATE INDEX IF NOT EXISTS idx_otp_send_phone_time ON otp_send_events(phone_number, created_at);"
        )
        conn.execute(
            "CREATE INDEX IF NOT EXISTS idx_otp_send_ip_time ON otp_send_events(ip_address, created_at);"
        )


@asynccontextmanager
async def lifespan(_app: FastAPI):
    if IS_PRODUCTION and not JWT_SECRET_ENV:
        raise RuntimeError("JWT_SECRET در محیط production تنظیم نشده است.")
    if not JWT_SECRET_ENV:
        logger.warning(
            "JWT_SECRET در فایل .env تنظیم نشده؛ کلید موقت تولید شد (با ری‌استارت سرور توکن‌ها منقضی می‌شوند)."
        )
    init_db()
    yield


class OtpRequestPayload(BaseModel):
    phone_number: str = Field(..., min_length=10, max_length=20)


class OtpVerifyPayload(BaseModel):
    phone_number: str = Field(..., min_length=10, max_length=20)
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


app = FastAPI(title="Rakhshyar Companion API", version="0.6.0", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["GET", "POST", "DELETE", "OPTIONS"],
    allow_headers=["Authorization", "Content-Type"],
)


def normalize_phone(raw: str) -> str:
    persian_map = str.maketrans("۰۱۲۳۴۵۶۷۸۹٠١٢٣٤٥٦٧٨٩", "01234567890123456789")
    digits = "".join(ch for ch in raw.translate(persian_map) if ch.isdigit())
    if digits.startswith("98") and len(digits) == 12:
        digits = "0" + digits[2:]
    elif digits.startswith("0098") and len(digits) == 14:
        digits = "0" + digits[4:]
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


def assert_same_user(requested_user_id: str, current_user_id: str) -> None:
    if requested_user_id.strip() != current_user_id:
        raise HTTPException(
            status_code=403,
            detail="دسترسی به اطلاعات حساب کاربری دیگر مجاز نیست.",
        )


def reserve_otp_send_slot(phone: str, ip_address: str) -> None:
    now_ts = time.time()
    error_detail: Optional[str] = None
    retry_after = 0

    with get_conn(immediate=True) as conn:
        conn.execute(
            "DELETE FROM otp_send_events WHERE created_at < ?;",
            (now_ts - 86400,),
        )

        last_row = conn.execute(
            "SELECT MAX(created_at) AS last_ts FROM otp_send_events WHERE phone_number = ?;",
            (phone,),
        ).fetchone()
        if last_row and last_row["last_ts"] is not None:
            elapsed = now_ts - float(last_row["last_ts"])
            if elapsed < OTP_COOLDOWN_SECONDS:
                retry_after = max(1, int(OTP_COOLDOWN_SECONDS - elapsed))
                error_detail = f"لطفاً {retry_after} ثانیه صبر کنید و سپس دوباره کد بگیرید."

        if not error_detail:
            phone_hour_count = conn.execute(
                "SELECT COUNT(*) AS cnt FROM otp_send_events WHERE phone_number = ? AND created_at >= ?;",
                (phone, now_ts - 3600),
            ).fetchone()["cnt"]
            if phone_hour_count >= OTP_MAX_PER_PHONE_HOUR:
                retry_after = 3600
                error_detail = "تعداد درخواست کد تایید در یک ساعت گذشته بیش از حد مجاز است."

        if not error_detail:
            phone_day_count = conn.execute(
                "SELECT COUNT(*) AS cnt FROM otp_send_events WHERE phone_number = ? AND created_at >= ?;",
                (phone, now_ts - 86400),
            ).fetchone()["cnt"]
            if phone_day_count >= OTP_MAX_PER_PHONE_DAY:
                retry_after = 3600
                error_detail = "سقف روزانه دریافت کد تایید برای این شماره پر شده است."

        if not error_detail:
            ip_hour_count = conn.execute(
                "SELECT COUNT(*) AS cnt FROM otp_send_events WHERE ip_address = ? AND created_at >= ?;",
                (ip_address, now_ts - 3600),
            ).fetchone()["cnt"]
            if ip_hour_count >= OTP_MAX_PER_IP_HOUR:
                retry_after = 3600
                error_detail = "تعداد درخواست‌های ارسالی از این اینترنت بیش از حد مجاز است."

        if not error_detail:
            conn.execute(
                "INSERT INTO otp_send_events (phone_number, ip_address, created_at) VALUES (?, ?, ?);",
                (phone, ip_address, now_ts),
            )

    if error_detail:
        raise HTTPException(
            status_code=429,
            detail=error_detail,
            headers={"Retry-After": str(retry_after)},
        )


def upsert_vehicle_row(
    conn: sqlite3.Connection,
    item: VehicleItemPayload,
    current_user_id: str,
) -> None:
    if item.user_id and item.user_id.strip():
        assert_same_user(item.user_id, current_user_id)

    incoming_updated = item.updated_at or utc_now_iso()
    ensure_user_exists(conn, current_user_id, incoming_updated)

    resolved_model_name = (item.model_name or item.brand or "").strip()

    existing = conn.execute(
        "SELECT user_id, updated_at FROM vehicles WHERE client_id = ?;",
        (item.client_id,),
    ).fetchone()

    if existing:
        if existing["user_id"] != current_user_id:
            raise HTTPException(
                status_code=403,
                detail="این شناسه خودرو متعلق به کاربر دیگری است.",
            )
        if existing["updated_at"] and existing["updated_at"] > incoming_updated:
            return

    conn.execute(
        """
        INSERT INTO vehicles (
            client_id, user_id, brand, model_name, nickname, year_label,
            current_km, monthly_km_estimate, sync_status, updated_at
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'synced', ?)
        ON CONFLICT(client_id) DO UPDATE SET
            brand = excluded.brand,
            model_name = excluded.model_name,
            nickname = excluded.nickname,
            year_label = excluded.year_label,
            current_km = excluded.current_km,
            monthly_km_estimate = excluded.monthly_km_estimate,
            sync_status = 'synced',
            updated_at = excluded.updated_at
        WHERE vehicles.user_id = excluded.user_id;
        """,
        (
            item.client_id,
            current_user_id,
            item.brand,
            resolved_model_name,
            item.nickname,
            item.year_label,
            item.current_km,
            item.monthly_km_estimate,
            incoming_updated,
        ),
    )


@app.get("/health")
def health_check() -> dict[str, Any]:
    with get_conn() as conn:
        conn.execute("SELECT 1;")
    return {
        "status": "ok",
        "database": "sqlite_local",
        "google_auth_configured": bool(GOOGLE_CLIENT_ID),
        "sms_configured": SMS_CONFIGURED,
    }


@app.post("/auth/otp/request")
def request_otp(payload: OtpRequestPayload, request: Request) -> dict[str, Any]:
    phone = normalize_phone(payload.phone_number)
    ip_address = get_client_ip(request)
    reserve_otp_send_slot(phone, ip_address)

    code = f"{secrets.randbelow(900000) + 100000:06d}"
    expires_at = time.time() + OTP_TTL_SECONDS
    code_hash = hash_otp_code(phone, code)

    with get_conn(immediate=True) as conn:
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

    try:
        send_otp_message(phone, code)
    except HTTPException:
        # در صورت خطای درگاه پیامک، کد ارسال‌نشده پاک می‌شود اما رکورد Rate Limit باقی می‌ماند
        with get_conn() as conn:
            conn.execute("DELETE FROM otp_challenges WHERE phone_number = ?;", (phone,))
        raise

    return {
        "ok": True,
        "expires_in": OTP_TTL_SECONDS,
        "retry_after": OTP_COOLDOWN_SECONDS,
    }


@app.post("/auth/otp/verify")
def verify_otp(payload: OtpVerifyPayload) -> dict[str, Any]:
    phone = normalize_phone(payload.phone_number)
    code = normalize_code(payload.code)
    if len(code) != 6:
        raise HTTPException(status_code=400, detail="کد تایید ۶ رقمی را وارد کنید.")

    now_ts = time.time()
    error_status: Optional[int] = None
    error_detail: Optional[str] = None
    user_dict: Optional[dict[str, Any]] = None

    with get_conn(immediate=True) as conn:
        row = conn.execute(
            "SELECT phone_number, code_hash, expires_at, attempts FROM otp_challenges WHERE phone_number = ?;",
            (phone,),
        ).fetchone()

        if not row or now_ts > float(row["expires_at"]):
            if row:
                conn.execute("DELETE FROM otp_challenges WHERE phone_number = ?;", (phone,))
            error_status = 400
            error_detail = "کد تایید منقضی شده یا نامعتبر است. مجدداً درخواست دهید."
        else:
            attempts = int(row["attempts"])
            if attempts >= OTP_MAX_ATTEMPTS:
                error_status = 429
                error_detail = "تعداد تلاش‌های مجاز به پایان رسید. کد جدید دریافت کنید."
            else:
                expected_hash = hash_otp_code(phone, code)
                if not secrets.compare_digest(str(row["code_hash"]), expected_hash):
                    conn.execute(
                        "UPDATE otp_challenges SET attempts = attempts + 1 WHERE phone_number = ?;",
                        (phone,),
                    )
                    error_status = 400
                    error_detail = "کد تایید اشتباه است."
                else:
                    conn.execute("DELETE FROM otp_challenges WHERE phone_number = ?;", (phone,))
                    ensure_user_exists(conn, phone, utc_now_iso())
                    user_row = conn.execute("SELECT * FROM users WHERE id = ?;", (phone,)).fetchone()
                    user_dict = dict(user_row) if user_row else None

    if error_status is not None:
        raise HTTPException(status_code=error_status, detail=error_detail)

    access_token = create_access_token(phone)
    return {
        "ok": True,
        "verified": True,
        "access_token": access_token,
        "token_type": "bearer",
        "expires_in": JWT_EXPIRE_MINUTES * 60,
        "user": user_dict,
    }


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
        id_info = id_token.verify_token(
            token,
            google_requests.Request(),
            GOOGLE_CLIENT_ID,
            certs_url="https://google-certs-proxy.arashafshar71382.workers.dev",
        )
    except Exception:
        raise HTTPException(status_code=401, detail="توکن گوگل معتبر نیست.")

    if not id_info.get("email_verified", False):
        raise HTTPException(status_code=401, detail="ایمیل حساب گوگل تایید نشده است.")

    email = (id_info.get("email") or "").strip().lower()
    if not email:
        raise HTTPException(status_code=400, detail="ایمیل حساب گوگل یافت نشد.")

    google_name = (id_info.get("name") or "").strip()
    user_id = f"google:{email}"
    now_iso = utc_now_iso()

    with get_conn() as conn:
        existing = conn.execute(
            "SELECT id, full_name FROM users WHERE id = ?;",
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

    access_token = create_access_token(user_id)
    return {
        "ok": True,
        "verified": True,
        "access_token": access_token,
        "token_type": "bearer",
        "expires_in": JWT_EXPIRE_MINUTES * 60,
        "user": dict(user_row),
    }


@app.post("/auth/logout")
def logout(
    credentials: Optional[HTTPAuthorizationCredentials] = Depends(bearer_scheme),
) -> dict[str, Any]:
    if not credentials or credentials.scheme.lower() != "bearer" or not credentials.credentials:
        raise HTTPException(
            status_code=401,
            detail="برای انجام این عملیات ابتدا وارد حساب کاربری شوید.",
            headers={"WWW-Authenticate": "Bearer"},
        )
    try:
        payload = jwt.decode(
            credentials.credentials,
            get_jwt_secret(),
            algorithms=[JWT_ALGORITHM],
            options={"require": ["sub", "jti", "iat"], "verify_exp": False},
        )
    except jwt.InvalidTokenError:
        raise HTTPException(
            status_code=401,
            detail="توکن احراز هویت نامعتبر است.",
            headers={"WWW-Authenticate": "Bearer"},
        )

    user_id = str(payload.get("sub") or "").strip()
    jti = str(payload.get("jti") or "").strip()
    if not user_id or not jti:
        raise HTTPException(
            status_code=401,
            detail="توکن احراز هویت نامعتبر است.",
            headers={"WWW-Authenticate": "Bearer"},
        )

    now_ts = time.time()
    with get_conn() as conn:
        cursor = conn.execute(
            """
            UPDATE user_sessions
            SET revoked_at = ?
            WHERE jti = ? AND user_id = ? AND revoked_at IS NULL;
            """,
            (now_ts, jti, user_id),
        )
        revoked = cursor.rowcount > 0

    return {"ok": True, "revoked": revoked}


@app.post("/users/profile")
def upsert_user_profile(
    payload: UserProfilePayload,
    current_user_id: str = Depends(get_current_user_id),
) -> dict[str, Any]:
    assert_same_user(payload.id, current_user_id)
    updated_at = payload.updated_at or utc_now_iso()

    effective_email = (
        clean_email(None, current_user_id)
        if current_user_id.startswith("google:")
        else clean_email(payload.email, current_user_id)
    )
    effective_phone = (
        current_user_id
        if current_user_id.startswith("09")
        else (normalize_phone(payload.phone_number) if payload.phone_number else None)
    )

    with get_conn() as conn:
        existing = conn.execute(
            "SELECT updated_at FROM users WHERE id = ?;",
            (current_user_id,),
        ).fetchone()

        if existing and existing["updated_at"] and existing["updated_at"] > updated_at:
            row = conn.execute("SELECT * FROM users WHERE id = ?;", (current_user_id,)).fetchone()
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
                current_user_id,
                payload.full_name,
                effective_phone,
                effective_email,
                1 if payload.has_vehicle else 0,
                updated_at,
            ),
        )
        row = conn.execute("SELECT * FROM users WHERE id = ?;", (current_user_id,)).fetchone()

    return {"ok": True, "user": dict(row)}


@app.post("/vehicles/sync")
def sync_vehicles(
    payload: VehiclesSyncRequest,
    current_user_id: str = Depends(get_current_user_id),
) -> dict[str, Any]:
    if payload.user_id and payload.user_id.strip():
        assert_same_user(payload.user_id, current_user_id)

    with get_conn() as conn:
        ensure_user_exists(conn, current_user_id, utc_now_iso())

        for item in payload.vehicles:
            upsert_vehicle_row(conn, item, current_user_id)

        rows = conn.execute(
            "SELECT * FROM vehicles WHERE user_id = ? ORDER BY updated_at DESC;",
            (current_user_id,),
        ).fetchall()

    return {"ok": True, "vehicles": [dict(r) for r in rows]}


@app.get("/vehicles/{user_id}")
def get_user_vehicles(
    user_id: str,
    current_user_id: str = Depends(get_current_user_id),
) -> dict[str, Any]:
    assert_same_user(user_id, current_user_id)
    with get_conn() as conn:
        rows = conn.execute(
            "SELECT * FROM vehicles WHERE user_id = ? ORDER BY updated_at DESC;",
            (current_user_id,),
        ).fetchall()
    return {"ok": True, "vehicles": [dict(r) for r in rows]}


@app.delete("/vehicles/{client_id}")
def delete_vehicle(
    client_id: str,
    current_user_id: str = Depends(get_current_user_id),
) -> dict[str, Any]:
    with get_conn() as conn:
        row = conn.execute(
            "SELECT user_id FROM vehicles WHERE client_id = ?;",
            (client_id,),
        ).fetchone()
        if not row:
            raise HTTPException(status_code=404, detail="خودرو یافت نشد.")
        if row["user_id"] != current_user_id:
            raise HTTPException(status_code=403, detail="اجازه حذف این خودرو را ندارید.")

        conn.execute(
            "DELETE FROM vehicles WHERE client_id = ? AND user_id = ?;",
            (client_id, current_user_id),
        )
        conn.execute(
            "DELETE FROM service_records WHERE vehicle_id = ? AND user_id = ?;",
            (client_id, current_user_id),
        )
        conn.execute(
            "DELETE FROM symptom_logs WHERE vehicle_id = ? AND user_id = ?;",
            (client_id, current_user_id),
        )
        conn.execute(
            "DELETE FROM vehicle_documents WHERE vehicle_id = ? AND user_id = ?;",
            (client_id, current_user_id),
        )
    return {"ok": True, "deleted_client_id": client_id}


@app.post("/companion/sync")
def sync_companion_records(
    payload: CompanionSyncRequest,
    current_user_id: str = Depends(get_current_user_id),
) -> dict[str, Any]:
    assert_same_user(payload.user_id, current_user_id)
    now_iso = utc_now_iso()

    with get_conn() as conn:
        ensure_user_exists(conn, current_user_id, now_iso)

        def check_existing_owner(table: str, row_id: str) -> None:
            existing = conn.execute(
                f"SELECT user_id FROM {table} WHERE id = ?;",
                (row_id,),
            ).fetchone()
            if existing and existing["user_id"] != current_user_id:
                raise HTTPException(
                    status_code=403,
                    detail="امکان ویرایش اطلاعات کاربر دیگر وجود ندارد.",
                )

        def check_vehicle_owner(vehicle_id: Optional[str]) -> None:
            if not vehicle_id:
                return
            existing_v = conn.execute(
                "SELECT user_id FROM vehicles WHERE client_id = ?;",
                (vehicle_id,),
            ).fetchone()
            if existing_v and existing_v["user_id"] != current_user_id:
                raise HTTPException(
                    status_code=403,
                    detail="امکان ثبت رکورد برای خودروی کاربر دیگر وجود ندارد.",
                )

        for rec in payload.service_records:
            check_existing_owner("service_records", rec.id)
            check_vehicle_owner(rec.vehicle_id)
        for sym in payload.symptom_logs:
            check_existing_owner("symptom_logs", sym.id)
            check_vehicle_owner(sym.vehicle_id)
        for doc in payload.vehicle_documents:
            check_existing_owner("vehicle_documents", doc.id)
            check_vehicle_owner(doc.vehicle_id)

        service_ids = [rec.id for rec in payload.service_records]
        if service_ids:
            placeholders = ",".join("?" for _ in service_ids)
            conn.execute(
                f"DELETE FROM service_records WHERE user_id = ? AND id NOT IN ({placeholders});",
                [current_user_id, *service_ids],
            )
        else:
            conn.execute("DELETE FROM service_records WHERE user_id = ?;", (current_user_id,))

        symptom_ids = [sym.id for sym in payload.symptom_logs]
        if symptom_ids:
            placeholders = ",".join("?" for _ in symptom_ids)
            conn.execute(
                f"DELETE FROM symptom_logs WHERE user_id = ? AND id NOT IN ({placeholders});",
                [current_user_id, *symptom_ids],
            )
        else:
            conn.execute("DELETE FROM symptom_logs WHERE user_id = ?;", (current_user_id,))

        doc_ids = [doc.id for doc in payload.vehicle_documents]
        if doc_ids:
            placeholders = ",".join("?" for _ in doc_ids)
            conn.execute(
                f"DELETE FROM vehicle_documents WHERE user_id = ? AND id NOT IN ({placeholders});",
                [current_user_id, *doc_ids],
            )
        else:
            conn.execute("DELETE FROM vehicle_documents WHERE user_id = ?;", (current_user_id,))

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
                    updated_at = excluded.updated_at
                WHERE service_records.user_id = excluded.user_id;
                """,
                (
                    rec.id,
                    current_user_id,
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
                    updated_at = excluded.updated_at
                WHERE symptom_logs.user_id = excluded.user_id;
                """,
                (
                    sym.id,
                    current_user_id,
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
                    updated_at = excluded.updated_at
                WHERE vehicle_documents.user_id = excluded.user_id;
                """,
                (
                    doc.id,
                    current_user_id,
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
def get_user_full_state(
    user_id: str,
    current_user_id: str = Depends(get_current_user_id),
) -> dict[str, Any]:
    assert_same_user(user_id, current_user_id)
    with get_conn() as conn:
        user_row = conn.execute("SELECT * FROM users WHERE id = ?;", (current_user_id,)).fetchone()
        vehicle_rows = conn.execute(
            "SELECT * FROM vehicles WHERE user_id = ? ORDER BY updated_at DESC;",
            (current_user_id,),
        ).fetchall()
        service_rows = conn.execute(
            "SELECT * FROM service_records WHERE user_id = ? ORDER BY updated_at DESC;",
            (current_user_id,),
        ).fetchall()
        symptom_rows = conn.execute(
            "SELECT * FROM symptom_logs WHERE user_id = ? ORDER BY updated_at DESC;",
            (current_user_id,),
        ).fetchall()
        doc_rows = conn.execute(
            "SELECT * FROM vehicle_documents WHERE user_id = ? ORDER BY updated_at DESC;",
            (current_user_id,),
        ).fetchall()

    return {
        "ok": True,
        "user": dict(user_row) if user_row else None,
        "vehicles": [dict(r) for r in vehicle_rows],
        "service_records": [dict(r) for r in service_rows],
        "symptom_logs": [dict(r) for r in symptom_rows],
        "vehicle_documents": [dict(r) for r in doc_rows],
    }