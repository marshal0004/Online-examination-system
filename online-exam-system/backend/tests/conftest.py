"""Shared pytest fixtures for the exam backend test-suite.

Run all tests:
    cd /home/z/my-project/projects/online-exam-system/backend
    python -m pytest -v
"""

from __future__ import annotations

import os
import sys
import uuid
from pathlib import Path

BACKEND_ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(BACKEND_ROOT))

# Fresh test DB (config.py reads EXAM_DB_PATH env var)
TEST_DB = BACKEND_ROOT / "data" / "test_exam.db"
if TEST_DB.exists():
    TEST_DB.unlink()
os.environ["EXAM_DB_PATH"] = str(TEST_DB)
os.environ["EXAM_PORT"] = "8098"

import pytest  # type: ignore  # noqa: E402
from fastapi.testclient import TestClient  # noqa: E402

from app.main import app  # noqa: E402


def _make_client() -> TestClient:
    """Build a TestClient that works across starlette + httpx versions.

    Older starlette (<0.36) calls `httpx.Client(app=...)` which fails on
    httpx>=0.28 because Client.__init__ no longer accepts `app`. We build
    an ASGITransport explicitly to stay compatible with both.
    """
    try:
        import httpx  # type: ignore

        transport = httpx.ASGITransport(app=app)
        return TestClient(app, transport=transport)
    except (TypeError, AttributeError):
        return TestClient(app)


@pytest.fixture(scope="module")
def client():
    """Module-scoped TestClient — seeds once, shared across tests."""
    with _make_client() as c:
        yield c


@pytest.fixture
def unique_email():
    return f"test_{uuid.uuid4().hex[:8]}@example.com"


@pytest.fixture
def registered_user(client, unique_email):
    payload = {"name": "Test User", "email": unique_email, "password": "password123"}
    r = client.post("/api/auth/register", json=payload)
    assert r.status_code == 201, r.text
    body = r.json()["data"]
    return {
        "name": payload["name"],
        "email": payload["email"],
        "password": payload["password"],
        "token": body["token"],
        "user": body["user"],
        "headers": {"Authorization": f"Bearer {body['token']}"},
    }


@pytest.fixture
def auth_headers(registered_user):
    return registered_user["headers"]


@pytest.fixture
def started_attempt(client, auth_headers):
    """Start a python-basics attempt and return its id + the questions."""
    r = client.post(
        "/api/attempts", headers=auth_headers, json={"exam_id": "python-basics"}
    )
    assert r.status_code == 201, r.text
    data = r.json()["data"]
    return {
        "attempt_id": data["attempt_id"],
        "questions": data["questions"],
        "exam": data["exam"],
    }


@pytest.fixture
def now_iso():
    """ISO 8601 UTC timestamp for submitted_at (server enforces ±1min)."""
    from datetime import datetime, timezone

    return datetime.now(timezone.utc).isoformat()
