"""FastAPI app factory + CORS + startup seeding.

Entry point: `uvicorn app.main:app` (port 8002).
"""
from __future__ import annotations

from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import RedirectResponse
from starlette.exceptions import HTTPException as StarletteHTTPException

from .core.config import (
    APP_NAME,
    APP_VERSION,
    CORS_ALLOW_CREDENTIALS,
    CORS_ALLOW_ORIGINS,
    SERVICE_NAME,
)
from .core.db import init_schema
from .core.responses import error_response
from .routers import attempts, auth, exams, stats
from .schemas import SCHEMA_SQL
from .services import exam_service


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Startup: init schema + seed; Shutdown: nothing required."""
    # 1. Apply schema (idempotent — CREATE TABLE IF NOT EXISTS)
    await init_schema(SCHEMA_SQL)

    # 2. Seed exams (no-op if exams table already has rows)
    n_exams = await exam_service.seed_exams_if_empty()
    print(
        f"[startup] Seeded: exams={n_exams}",
        flush=True,
    )

    yield  # app runs

    # shutdown — nothing to close (aiosqlite opens per-call)


app = FastAPI(
    title=APP_NAME,
    version=APP_VERSION,
    description=(
        "Backend API for the Online Examination System — JWT auth, exam "
        "catalog, timed MCQ attempts, and server-side scoring with full "
        "per-question review."
    ),
    docs_url="/docs",
    redoc_url="/redoc",
    openapi_url="/openapi.json",
    lifespan=lifespan,
)

# ---------------------------------------------------------------------------
# CORS — allow everything for dev
# ---------------------------------------------------------------------------
app.add_middleware(
    CORSMiddleware,
    allow_origins=CORS_ALLOW_ORIGINS,
    allow_credentials=CORS_ALLOW_CREDENTIALS,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ---------------------------------------------------------------------------
# Routers
# ---------------------------------------------------------------------------
app.include_router(auth.router)
app.include_router(exams.router)
app.include_router(attempts.router)
app.include_router(stats.router)


# ---------------------------------------------------------------------------
# Custom exception handlers — keep envelope consistent
# ---------------------------------------------------------------------------
@app.exception_handler(StarletteHTTPException)
async def http_exception_handler(request: Request, exc: StarletteHTTPException):
    msg = exc.detail if isinstance(exc.detail, str) else "HTTP error"
    return error_response(message=msg, status_code=exc.status_code)


@app.exception_handler(RequestValidationError)
async def validation_exception_handler(request: Request, exc: RequestValidationError):
    # Pydantic v2's exc.errors() may carry non-JSON-serializable `ctx`
    # objects (e.g. the original ValueError raised by a field_validator or
    # model_validator). Strip them down to a JSON-safe subset so the
    # envelope is always serializable.
    safe_errors = []
    for err in exc.errors():
        clean = {
            "loc": list(err.get("loc", [])),
            "msg": err.get("msg", ""),
            "type": err.get("type", ""),
        }
        if "input" in err:
            try:
                import json as _json

                _json.dumps(err["input"])
                clean["input"] = err["input"]
            except (TypeError, ValueError):
                clean["input"] = "<unserializable>"
        safe_errors.append(clean)
    return error_response(
        message="Validation failed",
        status_code=422,
        data=safe_errors,
    )


@app.exception_handler(Exception)
async def unhandled_exception_handler(request: Request, exc: Exception):
    return error_response(
        message="Internal server error",
        status_code=500,
    )


# ---------------------------------------------------------------------------
# Root + health
# ---------------------------------------------------------------------------
@app.get("/", include_in_schema=False)
async def root():
    """Redirect root to /docs for convenience."""
    return RedirectResponse(url="/docs")


@app.get("/api/health", tags=["health"])
async def health():
    return {
        "success": True,
        "data": {
            "status": "ok",
            "service": SERVICE_NAME,
            "version": APP_VERSION,
        },
        "message": "Service healthy",
    }
