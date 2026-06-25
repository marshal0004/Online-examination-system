"""Auth router: POST /api/auth/register, POST /api/auth/login, GET /api/auth/me."""
from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import OAuth2PasswordRequestForm

from app.core.responses import ok
from app.core.security import get_current_user_id
from app.models.user import UserCreate
from app.services import user_service

router = APIRouter(prefix="/api/auth", tags=["auth"])


@router.post("/register", status_code=status.HTTP_201_CREATED)
async def register(payload: UserCreate):
    """Register a new user. Returns {user, token}."""
    try:
        user_out, token = await user_service.register_user(payload)
    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=str(e),
        )
    return ok(
        data={"user": user_out.model_dump(mode="json"), "token": token},
        message="Registration successful",
        status_code=201,
    )


@router.post("/login")
async def login(form: OAuth2PasswordRequestForm = Depends()):
    """OAuth2 password flow login. `username` field carries the email.
    Returns {user, token}.
    """
    result = await user_service.authenticate_user(form.username, form.password)
    if not result:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password",
            headers={"WWW-Authenticate": "Bearer"},
        )
    user_out, token = result
    return ok(
        data={"user": user_out.model_dump(mode="json"), "token": token},
        message="Login successful",
    )


@router.get("/me")
async def me(user_id: str = Depends(get_current_user_id)):
    """Return the current authenticated user's profile."""
    user_out = await user_service.get_user_by_id(user_id)
    if not user_out:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found",
        )
    return ok(data=user_out.model_dump(mode="json"), message="Profile fetched")
