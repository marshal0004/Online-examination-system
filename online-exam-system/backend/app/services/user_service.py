"""User service: register, login, fetch by id."""
from __future__ import annotations

import uuid

from app.core import db as db_module
from app.core import security
from app.models.user import UserCreate, UserInDB, UserOut


async def get_user_by_email(email: str) -> UserInDB | None:
    """Return user row by email (case-insensitive) or None."""
    row = await db_module.fetch_one(
        "SELECT id, name, email, password_hash, created_at FROM users WHERE lower(email) = lower(?)",
        (email,),
    )
    if not row:
        return None
    return UserInDB(**row)


async def get_user_by_id(user_id: str) -> UserOut | None:
    """Return user (public fields) by id or None."""
    row = await db_module.fetch_one(
        "SELECT id, name, email, created_at FROM users WHERE id = ?",
        (user_id,),
    )
    if not row:
        return None
    return UserOut(**row)


async def register_user(payload: UserCreate) -> tuple[UserOut, str]:
    """Create a new user. Raises ValueError if email already exists.
    Returns (user_out, jwt_token)."""
    existing = await get_user_by_email(payload.email)
    if existing:
        raise ValueError("A user with this email already exists")

    user_id = uuid.uuid4().hex
    password_hash = security.hash_password(payload.password)

    async with db_module.db_transaction() as conn:
        await conn.execute(
            "INSERT INTO users (id, name, email, password_hash) VALUES (?, ?, ?, ?)",
            (user_id, payload.name.strip(), payload.email.lower().strip(), password_hash),
        )
        await conn.commit()

    user_out = UserOut(
        id=user_id,
        name=payload.name.strip(),
        email=payload.email.lower().strip(),
        created_at=_now_iso(),
    )
    token = security.create_access_token(subject=user_id, extra={"email": user_out.email})
    return user_out, token


async def authenticate_user(email: str, password: str) -> tuple[UserOut, str] | None:
    """Verify credentials and return (user, token) or None on bad login."""
    user = await get_user_by_email(email)
    if not user:
        return None
    if not security.verify_password(password, user.password_hash):
        return None
    user_out = UserOut(
        id=user.id, name=user.name, email=user.email, created_at=user.created_at
    )
    token = security.create_access_token(subject=user.id, extra={"email": user.email})
    return user_out, token


def _now_iso() -> str:
    from datetime import datetime, timezone

    return datetime.now(timezone.utc).isoformat()
