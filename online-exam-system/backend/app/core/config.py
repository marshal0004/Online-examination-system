"""Application settings for the Online Examination System backend.

All values are read from environment variables with sensible dev defaults so
the backend runs out of the box via `python run.py` or `bash run.sh`.

Importing this module has side effects: it pushes JWT settings into the
copied `security.py` module and sets the DB path on the copied `db.py`
module, so the rest of the app (services, routers) can use them
transparently. This mirrors the cafe backend's pattern.
"""
from __future__ import annotations

import os
import secrets
from pathlib import Path

# ---------------------------------------------------------------------------
# Paths
# ---------------------------------------------------------------------------
BACKEND_ROOT: Path = Path(__file__).resolve().parent.parent.parent  # .../backend
DATA_DIR: Path = BACKEND_ROOT / "data"
DATA_DIR.mkdir(parents=True, exist_ok=True)

DB_PATH: str = os.environ.get("EXAM_DB_PATH", str(DATA_DIR / "exam.db"))

# ---------------------------------------------------------------------------
# Server
# ---------------------------------------------------------------------------
PORT: int = int(os.environ.get("EXAM_PORT", os.environ.get("PORT", "8002")))
HOST: str = os.environ.get("EXAM_HOST", os.environ.get("HOST", "0.0.0.0"))

# ---------------------------------------------------------------------------
# JWT — env-overridable. Stable random dev secret per process if env missing.
# In production MUST come from env. Documented in README.
# ---------------------------------------------------------------------------
JWT_SECRET: str = os.environ.get(
    "EXAM_JWT_SECRET",
    "exam-backend-dev-secret-please-override-in-prod-" + secrets.token_hex(16),
)
JWT_ALGORITHM: str = "HS256"
JWT_EXPIRE_MINUTES: int = 60 * 24 * 7  # 7 days

# ---------------------------------------------------------------------------
# App metadata
# ---------------------------------------------------------------------------
APP_NAME: str = "Online Examination System API"
APP_VERSION: str = "1.0.0"
SERVICE_NAME: str = "online-exam-system-backend"

# ---------------------------------------------------------------------------
# CORS — wide-open for dev
# ---------------------------------------------------------------------------
CORS_ALLOW_ORIGINS: list[str] = ["*"]
CORS_ALLOW_CREDENTIALS: bool = False


# ---------------------------------------------------------------------------
# Apply JWT settings into the copied security module BEFORE app startup so
# create_access_token / decode_access_token use our values.
# ---------------------------------------------------------------------------
from . import security as _security  # noqa: E402

_security.JWT_SECRET = JWT_SECRET
_security.JWT_ALGORITHM = JWT_ALGORITHM
_security.JWT_EXPIRE_MINUTES = JWT_EXPIRE_MINUTES


# ---------------------------------------------------------------------------
# Apply DB path into the copied db module before any query runs.
# ---------------------------------------------------------------------------
from . import db as _db  # noqa: E402

_db.set_db_path(DB_PATH)


def apply_to_security() -> None:
    """Push our config values into the shared security module so JWT
    issuance/verification uses our secret + algorithm + expiry.

    Kept for backwards compatibility — config already applies on import,
    so callers do not need to invoke this manually. It's a no-op-ish
    reapplication in case something mutates security.JWT_SECRET at runtime.
    """
    _security.JWT_SECRET = JWT_SECRET
    _security.JWT_ALGORITHM = JWT_ALGORITHM
    _security.JWT_EXPIRE_MINUTES = JWT_EXPIRE_MINUTES


__all__ = [
    "BACKEND_ROOT",
    "DATA_DIR",
    "DB_PATH",
    "PORT",
    "HOST",
    "JWT_SECRET",
    "JWT_ALGORITHM",
    "JWT_EXPIRE_MINUTES",
    "APP_NAME",
    "APP_VERSION",
    "SERVICE_NAME",
    "CORS_ALLOW_ORIGINS",
    "CORS_ALLOW_CREDENTIALS",
    "apply_to_security",
]
