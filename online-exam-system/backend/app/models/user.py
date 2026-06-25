"""User-related Pydantic models."""
from __future__ import annotations

from pydantic import BaseModel, ConfigDict, EmailStr, Field


class UserCreate(BaseModel):
    """Request body for POST /api/auth/register."""
    name: str = Field(..., min_length=1, max_length=100, description="User's full name")
    email: EmailStr
    password: str = Field(..., min_length=6, max_length=128, description="Password (min 6 chars)")


class UserOut(BaseModel):
    """Public user representation (no password hash)."""
    model_config = ConfigDict(from_attributes=True)

    id: str
    name: str
    email: EmailStr
    created_at: str


class UserInDB(BaseModel):
    """Internal representation including the password hash."""
    model_config = ConfigDict(from_attributes=True)

    id: str
    name: str
    email: EmailStr
    password_hash: str
    created_at: str
