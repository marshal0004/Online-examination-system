"""Smoke tests for the Online Examination System backend.

Run with:
    cd /home/z/my-project/projects/online-exam-system/backend
    python -m pytest tests/test_smoke.py -v
"""

from __future__ import annotations

import os
import sys
from pathlib import Path

# Ensure backend root is importable when running pytest from inside backend/
BACKEND_ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(BACKEND_ROOT))

# Use a temp DB so tests don't pollute the real exam.db
TEST_DB = BACKEND_ROOT / "data" / "test_exam.db"
if TEST_DB.exists():
    TEST_DB.unlink()
os.environ["EXAM_DB_PATH"] = str(TEST_DB)
os.environ["EXAM_PORT"] = "8098"

import pytest  # type: ignore
from fastapi.testclient import TestClient  # noqa: E402

from app.main import app  # noqa: E402
from app.services.attempt_service import compute_score  # noqa: E402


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
    with _make_client() as c:
        yield c


# ---------------- Health & root ----------------


def test_health(client):
    r = client.get("/api/health")
    assert r.status_code == 200
    body = r.json()
    assert body["success"] is True
    assert body["data"]["status"] == "ok"
    assert body["data"]["service"] == "online-exam-system-backend"


def test_root_redirects_to_docs(client):
    r = client.get("/", follow_redirects=False)
    assert r.status_code in (302, 307)


# ---------------- Stats ----------------


def test_stats(client):
    r = client.get("/api/stats")
    assert r.status_code == 200
    data = r.json()["data"]
    assert data["total_exams"] >= 5
    assert data["total_questions"] >= 50


# ---------------- Exams ----------------


def test_exams_list(client):
    r = client.get("/api/exams")
    assert r.status_code == 200
    items = r.json()["data"]
    assert len(items) >= 5
    # No `questions` field should leak in summaries
    assert all("questions" not in i for i in items)


def test_exams_filter_by_difficulty(client):
    r = client.get("/api/exams?difficulty=easy")
    assert r.status_code == 200
    items = r.json()["data"]
    assert all(i["difficulty"] == "easy" for i in items)


def test_exams_search(client):
    r = client.get("/api/exams?search=python")
    assert r.status_code == 200
    items = r.json()["data"]
    assert any("python" in i["name"].lower() for i in items)


def test_exam_detail(client):
    r = client.get("/api/exams/python-basics")
    assert r.status_code == 200
    data = r.json()["data"]
    assert data["id"] == "python-basics"
    assert data["question_count"] == 10
    # Should NOT include `questions` array
    assert "questions" not in data


def test_exam_detail_404(client):
    r = client.get("/api/exams/does-not-exist")
    assert r.status_code == 404


def test_exam_questions_requires_auth(client):
    r = client.get("/api/exams/python-basics/questions")
    assert r.status_code == 401


# ---------------- Auth ----------------


def test_register_and_me(client):
    r = client.post(
        "/api/auth/register",
        json={
            "name": "Test User",
            "email": "test@example.com",
            "password": "password123",
        },
    )
    assert r.status_code == 201, r.text
    token = r.json()["data"]["token"]

    r2 = client.get("/api/auth/me", headers={"Authorization": f"Bearer {token}"})
    assert r2.status_code == 200
    assert r2.json()["data"]["email"] == "test@example.com"


def test_register_duplicate(client):
    r = client.post(
        "/api/auth/register",
        json={"name": "Other", "email": "test@example.com", "password": "password123"},
    )
    assert r.status_code == 409


def test_register_short_password(client):
    r = client.post(
        "/api/auth/register",
        json={"name": "Short", "email": "short@example.com", "password": "123"},
    )
    assert r.status_code == 422


def test_login(client):
    r = client.post(
        "/api/auth/login",
        data={"username": "test@example.com", "password": "password123"},
    )
    assert r.status_code == 200
    assert "token" in r.json()["data"]


def test_login_bad_credentials(client):
    r = client.post(
        "/api/auth/login",
        data={"username": "test@example.com", "password": "wrongpassword"},
    )
    assert r.status_code == 401


# ---------------- Questions (auth) ----------------


def test_questions_no_correct_option(client):
    # Register a fresh user and grab a token
    reg = client.post(
        "/api/auth/register",
        json={"name": "Q User", "email": "q@example.com", "password": "password123"},
    )
    token = reg.json()["data"]["token"]
    headers = {"Authorization": f"Bearer {token}"}

    r = client.get("/api/exams/python-basics/questions", headers=headers)
    assert r.status_code == 200
    items = r.json()["data"]
    assert len(items) == 10
    # CRITICAL: no answer leak
    assert all("correct_option_index" not in q for q in items)
    assert all("explanation" not in q for q in items)
    assert all(len(q["options"]) == 4 for q in items)


# ---------------- Attempts ----------------


def _auth_user(client, email: str) -> str:
    reg = client.post(
        "/api/auth/register",
        json={"name": email.split("@")[0], "email": email, "password": "password123"},
    )
    if reg.status_code == 409:
        lg = client.post(
            "/api/auth/login", data={"username": email, "password": "password123"}
        )
        return lg.json()["data"]["token"]
    return reg.json()["data"]["token"]


def test_attempt_full_flow(client):
    token = _auth_user(client, "flow@example.com")
    headers = {"Authorization": f"Bearer {token}"}

    # Start attempt
    r = client.post("/api/attempts", headers=headers, json={"exam_id": "python-basics"})
    assert r.status_code == 201, r.text
    data = r.json()["data"]
    attempt_id = data["attempt_id"]
    assert data["exam"]["id"] == "python-basics"
    assert len(data["questions"]) == 10

    # Submit attempt — fetch the actual correct answers from DB (server-side truth)
    from datetime import datetime, timezone
    from app.services.exam_service import get_questions_full
    import asyncio

    full_qs = asyncio.get_event_loop().run_until_complete(
        get_questions_full("python-basics")
    )
    answers = {q.id: q.correct_option_index for q in full_qs}
    now_iso = datetime.now(timezone.utc).isoformat()
    r2 = client.put(
        f"/api/attempts/{attempt_id}",
        headers=headers,
        json={"answers": answers, "submitted_at": now_iso},
    )
    assert r2.status_code == 200, r2.text
    review = r2.json()["data"]["review"]
    assert review["correct_count"] == 10
    assert review["wrong_count"] == 0
    assert review["unanswered_count"] == 0
    assert review["attempt"]["percentage"] == 100.0
    assert review["attempt"]["passed"] is True
    assert review["attempt"]["status"] == "submitted"

    # Get attempt — should include correct answers now
    r3 = client.get(f"/api/attempts/{attempt_id}", headers=headers)
    assert r3.status_code == 200
    data3 = r3.json()["data"]
    assert data3["attempt"]["status"] == "submitted"
    # All review questions should expose correct_option_index + explanation
    for q in data3["questions"]:
        assert "correct_option_index" in q
        assert "explanation" in q

    # List attempts — should contain this one
    r4 = client.get("/api/attempts", headers=headers)
    assert r4.status_code == 200
    items = r4.json()["data"]
    assert any(a["id"] == attempt_id for a in items)


def test_attempt_resume(client):
    token = _auth_user(client, "resume@example.com")
    headers = {"Authorization": f"Bearer {token}"}

    # Start attempt
    r1 = client.post(
        "/api/attempts", headers=headers, json={"exam_id": "python-basics"}
    )
    attempt_id_1 = r1.json()["data"]["attempt_id"]

    # Start again — should resume, not create new
    r2 = client.post(
        "/api/attempts", headers=headers, json={"exam_id": "python-basics"}
    )
    assert r2.json()["data"]["attempt_id"] == attempt_id_1


def test_attempt_submit_unknown_question_id(client):
    token = _auth_user(client, "unk@example.com")
    headers = {"Authorization": f"Bearer {token}"}

    r1 = client.post(
        "/api/attempts", headers=headers, json={"exam_id": "python-basics"}
    )
    attempt_id = r1.json()["data"]["attempt_id"]

    r2 = client.put(
        f"/api/attempts/{attempt_id}",
        headers=headers,
        json={
            "answers": {"py-q1": 1, "nonexistent-q": 0},
            "submitted_at": __import__("datetime")
            .datetime.now(__import__("datetime").timezone.utc)
            .isoformat(),
        },
    )
    assert r2.status_code == 400


def test_attempt_double_submit(client):
    token = _auth_user(client, "dbl@example.com")
    headers = {"Authorization": f"Bearer {token}"}

    r1 = client.post(
        "/api/attempts", headers=headers, json={"exam_id": "python-basics"}
    )
    attempt_id = r1.json()["data"]["attempt_id"]

    from datetime import datetime, timezone

    now_iso = datetime.now(timezone.utc).isoformat()
    payload = {"answers": {"py-q1": 1}, "submitted_at": now_iso}
    r2 = client.put(f"/api/attempts/{attempt_id}", headers=headers, json=payload)
    assert r2.status_code == 200

    payload["submitted_at"] = datetime.now(timezone.utc).isoformat()
    r3 = client.put(f"/api/attempts/{attempt_id}", headers=headers, json=payload)
    assert r3.status_code == 400


def test_attempt_invalid_submitted_at_past(client):
    token = _auth_user(client, "past@example.com")
    headers = {"Authorization": f"Bearer {token}"}

    r1 = client.post(
        "/api/attempts", headers=headers, json={"exam_id": "python-basics"}
    )
    attempt_id = r1.json()["data"]["attempt_id"]

    # submitted_at well in the past (before started_at)
    r2 = client.put(
        f"/api/attempts/{attempt_id}",
        headers=headers,
        json={"answers": {"py-q1": 1}, "submitted_at": "2020-01-01T00:00:00+00:00"},
    )
    assert r2.status_code == 400


def test_attempt_404_for_other_user(client):
    # User A creates an attempt
    token_a = _auth_user(client, "a@example.com")
    headers_a = {"Authorization": f"Bearer {token_a}"}
    r = client.post(
        "/api/attempts", headers=headers_a, json={"exam_id": "python-basics"}
    )
    attempt_id = r.json()["data"]["attempt_id"]

    # User B tries to access it — should 404 (no leak)
    token_b = _auth_user(client, "b@example.com")
    headers_b = {"Authorization": f"Bearer {token_b}"}
    r2 = client.get(f"/api/attempts/{attempt_id}", headers=headers_b)
    assert r2.status_code == 404


def test_attempts_require_auth(client):
    r = client.get("/api/attempts")
    assert r.status_code == 401
    r2 = client.post("/api/attempts", json={"exam_id": "python-basics"})
    assert r2.status_code == 401


# ---------------- Pure scoring function ----------------


def test_compute_score_all_correct():
    qs = [{"id": "q1", "marks": 2, "correct_option_index": 1}]
    score, total, pct, passed = compute_score(qs, {"q1": 1}, 40.0)
    assert score == 2 and total == 2 and pct == 100.0 and passed is True


def test_compute_score_all_wrong():
    qs = [{"id": "q1", "marks": 2, "correct_option_index": 1}]
    score, total, pct, passed = compute_score(qs, {"q1": 0}, 40.0)
    assert score == 0 and pct == 0.0 and passed is False


def test_compute_score_partial():
    qs = [
        {"id": "q1", "marks": 2, "correct_option_index": 1},
        {"id": "q2", "marks": 1, "correct_option_index": 2},
        {"id": "q3", "marks": 1, "correct_option_index": 0},
    ]
    # q1 correct (2), q2 wrong (0), q3 unanswered (0) → 2 / 4 = 50%
    score, total, pct, passed = compute_score(qs, {"q1": 1, "q2": 0}, 40.0)
    assert score == 2 and total == 4 and pct == 50.0 and passed is True


def test_compute_score_empty_answers():
    qs = [{"id": "q1", "marks": 2, "correct_option_index": 1}]
    score, total, pct, passed = compute_score(qs, {}, 40.0)
    assert score == 0 and pct == 0.0 and passed is False
