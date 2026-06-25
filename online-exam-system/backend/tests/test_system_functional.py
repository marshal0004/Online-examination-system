"""Functional system tests for the exam backend.

Walks through the full user journey: browse exams → start attempt →
submit answers → review with explanations → view history. Also covers
the security-critical guarantees: correct answers NEVER leak before
submission, scoring is computed server-side, attempts are user-scoped.
"""
from __future__ import annotations

import pytest

pytestmark = pytest.mark.functional


# ---------------------------------------------------------------------------
# Envelope contract
# ---------------------------------------------------------------------------

class TestAPIEnvelope:
    def test_health_envelope(self, client):
        r = client.get("/api/health")
        body = r.json()
        assert body["success"] is True
        assert body["data"]["status"] == "ok"
        assert body["data"]["service"] == "online-exam-system-backend"

    def test_404_envelope(self, client):
        r = client.get("/api/exams/does-not-exist")
        assert r.status_code == 404
        body = r.json()
        assert body["success"] is False

    def test_401_envelope(self, client):
        r = client.get("/api/attempts")
        assert r.status_code == 401
        body = r.json()
        assert body["success"] is False


# ---------------------------------------------------------------------------
# Exams feature (PRD §5.2: exam listing)
# ---------------------------------------------------------------------------

class TestExamsFeature:
    def test_exams_list_has_5_plus(self, client):
        r = client.get("/api/exams")
        items = r.json()["data"]
        assert len(items) >= 5

    def test_exams_list_does_not_leak_questions(self, client):
        """Listing endpoint must NOT include the questions array."""
        r = client.get("/api/exams")
        items = r.json()["data"]
        assert all("questions" not in i for i in items)

    def test_exam_summary_fields(self, client):
        """PRD: name, subject, duration, total questions, difficulty, start."""
        r = client.get("/api/exams")
        item = r.json()["data"][0]
        required = {"id", "name", "duration_minutes", "question_count", "difficulty"}
        assert required.issubset(set(item.keys()))

    def test_filter_by_difficulty(self, client):
        r = client.get("/api/exams?difficulty=easy")
        items = r.json()["data"]
        assert all(i["difficulty"] == "easy" for i in items)

    def test_search_by_name(self, client):
        r = client.get("/api/exams?search=python")
        items = r.json()["data"]
        assert any("python" in i["name"].lower() for i in items)

    def test_exam_detail(self, client):
        r = client.get("/api/exams/python-basics")
        data = r.json()["data"]
        assert data["id"] == "python-basics"
        assert data["question_count"] == 10
        assert "questions" not in data

    def test_exam_detail_404(self, client):
        r = client.get("/api/exams/missing-exam")
        assert r.status_code == 404

    def test_stats_endpoint(self, client):
        r = client.get("/api/stats")
        data = r.json()["data"]
        assert data["total_exams"] >= 5
        assert data["total_questions"] >= 50


# ---------------------------------------------------------------------------
# Questions endpoint — auth-gated, no answer leak
# ---------------------------------------------------------------------------

class TestQuestionsSecurity:
    """The most security-critical feature in the exam backend: correct
    answers must NEVER be exposed to the client before submission."""

    def test_questions_require_auth(self, client):
        r = client.get("/api/exams/python-basics/questions")
        assert r.status_code == 401

    def test_questions_no_correct_option_index(self, client, auth_headers):
        r = client.get("/api/exams/python-basics/questions", headers=auth_headers)
        items = r.json()["data"]
        assert len(items) == 10
        for q in items:
            assert "correct_option_index" not in q
            assert "explanation" not in q
            assert len(q["options"]) == 4

    def test_questions_404_for_missing_exam(self, client, auth_headers):
        r = client.get("/api/exams/missing-exam/questions", headers=auth_headers)
        assert r.status_code == 404


# ---------------------------------------------------------------------------
# Auth flow
# ---------------------------------------------------------------------------

class TestAuthFlow:
    def test_register_login_me(self, client, unique_email):
        r = client.post(
            "/api/auth/register",
            json={"name": "Alice", "email": unique_email, "password": "password123"},
        )
        assert r.status_code == 201
        token = r.json()["data"]["token"]

        r2 = client.get("/api/auth/me", headers={"Authorization": f"Bearer {token}"})
        assert r2.status_code == 200
        assert r2.json()["data"]["email"] == unique_email

        r3 = client.post(
            "/api/auth/login",
            data={"username": unique_email, "password": "password123"},
        )
        assert r3.status_code == 200
        assert r3.json()["data"]["token"]

    def test_duplicate_register_409(self, client, unique_email):
        client.post(
            "/api/auth/register",
            json={"name": "Alice", "email": unique_email, "password": "password123"},
        )
        r = client.post(
            "/api/auth/register",
            json={"name": "Bob", "email": unique_email, "password": "password123"},
        )
        assert r.status_code == 409

    def test_login_wrong_password_401(self, client, unique_email):
        client.post(
            "/api/auth/register",
            json={"name": "Alice", "email": unique_email, "password": "password123"},
        )
        r = client.post(
            "/api/auth/login",
            data={"username": unique_email, "password": "wrong"},
        )
        assert r.status_code == 401


# ---------------------------------------------------------------------------
# Attempt lifecycle (PRD §5.3, §5.4: exam interface + result)
# ---------------------------------------------------------------------------

class TestAttemptFlow:
    """Start → submit → review → history — the core exam journey."""

    def test_full_attempt_perfect_score(self, client, auth_headers):
        from datetime import datetime, timezone
        # 1. Start
        r = client.post(
            "/api/attempts", headers=auth_headers, json={"exam_id": "python-basics"}
        )
        assert r.status_code == 201
        data = r.json()["data"]
        attempt_id = data["attempt_id"]
        assert len(data["questions"]) == 10

        # 2. Submit ALL correct answers — fetch the actual correct indices
        # from the DB (the /questions endpoint deliberately hides them)
        from app.services.exam_service import get_questions_full
        import asyncio
        full_qs = asyncio.get_event_loop().run_until_complete(get_questions_full("python-basics"))
        answers = {q.id: q.correct_option_index for q in full_qs}
        now_iso = datetime.now(timezone.utc).isoformat()
        r2 = client.put(
            f"/api/attempts/{attempt_id}",
            headers=auth_headers,
            json={"answers": answers, "submitted_at": now_iso},
        )
        assert r2.status_code == 200, r2.text
        review = r2.json()["data"]["review"]
        assert review["correct_count"] == 10
        assert review["wrong_count"] == 0
        assert review["attempt"]["percentage"] == 100.0
        assert review["attempt"]["passed"] is True

        # 3. Get attempt — review includes correct answers + explanations
        r3 = client.get(f"/api/attempts/{attempt_id}", headers=auth_headers)
        assert r3.status_code == 200
        for q in r3.json()["data"]["questions"]:
            assert "correct_option_index" in q
            assert "explanation" in q

        # 4. History includes this attempt
        r4 = client.get("/api/attempts", headers=auth_headers)
        assert any(a["id"] == attempt_id for a in r4.json()["data"])

    def test_attempt_resume(self, client, auth_headers):
        """Starting the same exam twice returns the same attempt_id."""
        r1 = client.post(
            "/api/attempts", headers=auth_headers, json={"exam_id": "python-basics"}
        )
        id1 = r1.json()["data"]["attempt_id"]
        r2 = client.post(
            "/api/attempts", headers=auth_headers, json={"exam_id": "python-basics"}
        )
        assert r2.json()["data"]["attempt_id"] == id1

    def test_submit_unknown_question_400(self, client, auth_headers, now_iso):
        r = client.post(
            "/api/attempts", headers=auth_headers, json={"exam_id": "python-basics"}
        )
        attempt_id = r.json()["data"]["attempt_id"]
        r2 = client.put(
            f"/api/attempts/{attempt_id}",
            headers=auth_headers,
            json={
                "answers": {"py-q1": 1, "fake-q": 0},
                "submitted_at": now_iso,
            },
        )
        assert r2.status_code == 400

    def test_double_submit_400(self, client, auth_headers):
        from datetime import datetime, timezone
        r = client.post(
            "/api/attempts", headers=auth_headers, json={"exam_id": "python-basics"}
        )
        attempt_id = r.json()["data"]["attempt_id"]
        now_iso = datetime.now(timezone.utc).isoformat()
        payload = {"answers": {"py-q1": 1}, "submitted_at": now_iso}
        assert client.put(
            f"/api/attempts/{attempt_id}", headers=auth_headers, json=payload
        ).status_code == 200
        # Second submit: re-compute now in case the first took >0s
        payload["submitted_at"] = datetime.now(timezone.utc).isoformat()
        assert client.put(
            f"/api/attempts/{attempt_id}", headers=auth_headers, json=payload
        ).status_code == 400

    def test_submit_past_time_400(self, client, auth_headers):
        """submitted_at before started_at must be rejected."""
        r = client.post(
            "/api/attempts", headers=auth_headers, json={"exam_id": "python-basics"}
        )
        attempt_id = r.json()["data"]["attempt_id"]
        r2 = client.put(
            f"/api/attempts/{attempt_id}",
            headers=auth_headers,
            json={"answers": {"py-q1": 1}, "submitted_at": "2020-01-01T00:00:00+00:00"},
        )
        assert r2.status_code == 400

    def test_attempt_404_for_other_user(self, client, unique_email):
        """User B cannot read User A's attempt."""
        a_email = unique_email
        b_email = f"b_{unique_email}"

        a = client.post(
            "/api/auth/register",
            json={"name": "Alice", "email": a_email, "password": "password123"},
        )
        a_token = a.json()["data"]["token"]
        a_headers = {"Authorization": f"Bearer {a_token}"}

        r = client.post(
            "/api/attempts", headers=a_headers, json={"exam_id": "python-basics"}
        )
        attempt_id = r.json()["data"]["attempt_id"]

        b = client.post(
            "/api/auth/register",
            json={"name": "Bob", "email": b_email, "password": "password123"},
        )
        b_token = b.json()["data"]["token"]
        b_headers = {"Authorization": f"Bearer {b_token}"}

        r2 = client.get(f"/api/attempts/{attempt_id}", headers=b_headers)
        assert r2.status_code == 404

    def test_attempts_require_auth(self, client):
        assert client.get("/api/attempts").status_code == 401
        assert client.post(
            "/api/attempts", json={"exam_id": "python-basics"}
        ).status_code == 401


# ---------------------------------------------------------------------------
# Validation contract
# ---------------------------------------------------------------------------

class TestValidation:
    def test_register_short_password_422(self, client, unique_email):
        r = client.post(
            "/api/auth/register",
            json={"name": "Alice", "email": unique_email, "password": "123"},
        )
        assert r.status_code == 422

    def test_register_invalid_email_422(self, client):
        r = client.post(
            "/api/auth/register",
            json={"name": "Alice", "email": "not-an-email", "password": "password123"},
        )
        assert r.status_code == 422

    def test_attempt_submit_invalid_option_422(self, client, auth_headers):
        from datetime import datetime, timezone
        r = client.post(
            "/api/attempts", headers=auth_headers, json={"exam_id": "python-basics"}
        )
        attempt_id = r.json()["data"]["attempt_id"]
        now_iso = datetime.now(timezone.utc).isoformat()
        r2 = client.put(
            f"/api/attempts/{attempt_id}",
            headers=auth_headers,
            json={"answers": {"py-q1": 99}, "submitted_at": now_iso},
        )
        assert r2.status_code == 422

    def test_missing_body_422(self, client):
        r = client.post("/api/auth/register", json={})
        assert r.status_code == 422
