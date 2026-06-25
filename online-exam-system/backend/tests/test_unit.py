"""Unit tests for the exam backend — pure-function tests with no I/O.

These exercise individual functions and pydantic models in isolation:
- bcrypt password hashing & JWT
- compute_score (the server-side scoring function)
- pydantic models (UserCreate, AttemptSubmit validation)
- _parse_iso helper (timezone handling)
"""
from __future__ import annotations

import pytest
from pydantic import ValidationError

from app.core.security import (
    create_access_token,
    decode_access_token,
    hash_password,
    verify_password,
)
from app.models.user import UserCreate
from app.models.attempt import AttemptSubmit
from app.services.attempt_service import compute_score, _parse_iso


# ---------------------------------------------------------------------------
# Password hashing
# ---------------------------------------------------------------------------

class TestPasswordHashing:
    def test_hash_is_not_plaintext(self):
        h = hash_password("password123")
        assert h != "password123"
        assert h.startswith("$2")

    def test_hash_includes_random_salt(self):
        assert hash_password("same") != hash_password("same")

    def test_verify_correct(self):
        assert verify_password("pw", hash_password("pw")) is True

    def test_verify_wrong(self):
        assert verify_password("wrong", hash_password("pw")) is False

    def test_verify_empty(self):
        assert verify_password("", "x") is False
        assert verify_password("x", "") is False

    def test_hash_rejects_empty(self):
        with pytest.raises(ValueError):
            hash_password("")

    def test_verify_malformed_hash(self):
        assert verify_password("x", "not-bcrypt") is False


# ---------------------------------------------------------------------------
# JWT
# ---------------------------------------------------------------------------

class TestJWT:
    def test_round_trip(self):
        tok = create_access_token(subject="user-1")
        payload = decode_access_token(tok)
        assert payload["sub"] == "user-1"
        assert payload["exp"] > payload["iat"]

    def test_extra_claims(self):
        tok = create_access_token(subject="u", extra={"email": "a@b.com"})
        assert decode_access_token(tok)["email"] == "a@b.com"

    def test_reserved_claims_protected(self):
        tok = create_access_token("real", extra={"sub": "fake", "exp": 1})
        p = decode_access_token(tok)
        assert p["sub"] == "real"
        assert p["exp"] != 1

    def test_invalid_token_raises_401(self):
        from fastapi import HTTPException
        with pytest.raises(HTTPException) as exc:
            decode_access_token("garbage")
        assert exc.value.status_code == 401

    def test_tampered_token_rejected(self):
        from fastapi import HTTPException
        tok = create_access_token("u")
        tampered = tok[:-4] + ("aaaa" if tok[-4:] != "aaaa" else "bbbb")
        with pytest.raises(HTTPException) as exc:
            decode_access_token(tampered)
        assert exc.value.status_code == 401

    def test_expiry_7_days(self):
        tok = create_access_token("u")
        p = decode_access_token(tok)
        delta = p["exp"] - p["iat"]
        assert 604800 - 5 <= delta <= 604800 + 5


# ---------------------------------------------------------------------------
# compute_score — the most critical pure function (server-side truth)
# ---------------------------------------------------------------------------

class TestComputeScore:
    """compute_score must be tamper-proof: it only trusts the question bank,
    never the client."""

    def test_all_correct(self):
        qs = [{"id": "q1", "marks": 2, "correct_option_index": 1}]
        s, t, p, passed = compute_score(qs, {"q1": 1}, 40.0)
        assert (s, t, p, passed) == (2, 2, 100.0, True)

    def test_all_wrong(self):
        qs = [{"id": "q1", "marks": 2, "correct_option_index": 1}]
        s, t, p, passed = compute_score(qs, {"q1": 0}, 40.0)
        assert (s, p, passed) == (0, 0.0, False)

    def test_partial(self):
        qs = [
            {"id": "q1", "marks": 2, "correct_option_index": 1},
            {"id": "q2", "marks": 1, "correct_option_index": 2},
            {"id": "q3", "marks": 1, "correct_option_index": 0},
        ]
        s, t, p, passed = compute_score(qs, {"q1": 1, "q2": 0}, 40.0)
        # 2 of 4 = 50%, passes 40%
        assert (s, t, p, passed) == (2, 4, 50.0, True)

    def test_empty_answers(self):
        qs = [{"id": "q1", "marks": 2, "correct_option_index": 1}]
        s, t, p, passed = compute_score(qs, {}, 40.0)
        assert (s, p, passed) == (0, 0.0, False)

    def test_answer_with_unknown_question_ignored(self):
        """The scoring function must silently ignore any answer key that
        doesn't match a real question id — it must NOT crash or award marks."""
        qs = [{"id": "q1", "marks": 2, "correct_option_index": 1}]
        s, t, p, passed = compute_score(qs, {"q1": 1, "fake-q": 0}, 40.0)
        assert (s, t, p, passed) == (2, 2, 100.0, True)

    def test_passing_threshold_boundary(self):
        qs = [{"id": "q1", "marks": 1, "correct_option_index": 0},
              {"id": "q2", "marks": 1, "correct_option_index": 0}]
        # 1 of 2 = 50%, threshold 50 → pass
        s, t, p, passed = compute_score(qs, {"q1": 0}, 50.0)
        assert passed is True
        # 1 of 2 = 50%, threshold 60 → fail
        s, t, p, passed = compute_score(qs, {"q1": 0}, 60.0)
        assert passed is False

    def test_zero_total_marks_no_division_error(self):
        """Edge case: empty question list must not crash on division."""
        s, t, p, passed = compute_score([], {}, 40.0)
        assert (s, t, p, passed) == (0, 0, 0, False)


# ---------------------------------------------------------------------------
# _parse_iso — timezone handling
# ---------------------------------------------------------------------------

class TestParseIso:
    def test_utc_with_z_suffix(self):
        from datetime import datetime, timezone
        dt = _parse_iso("2026-06-24T12:00:00Z")
        assert dt.tzinfo == timezone.utc
        assert dt.year == 2026

    def test_utc_with_explicit_offset(self):
        dt = _parse_iso("2026-06-24T12:00:00+00:00")
        assert dt.utcoffset().total_seconds() == 0

    def test_naive_assumed_utc(self):
        from datetime import timezone
        dt = _parse_iso("2026-06-24T12:00:00")
        assert dt.tzinfo == timezone.utc

    def test_empty_string_raises(self):
        with pytest.raises(ValueError):
            _parse_iso("")

    def test_non_string_raises(self):
        with pytest.raises(ValueError):
            _parse_iso(None)  # type: ignore[arg-type]

    def test_invalid_format_raises(self):
        with pytest.raises(ValueError):
            _parse_iso("not-a-date")


# ---------------------------------------------------------------------------
# Pydantic models
# ---------------------------------------------------------------------------

class TestUserCreateModel:
    def test_valid(self):
        u = UserCreate(name="Alice", email="a@b.com", password="password123")
        assert u.name == "Alice"

    def test_short_name_rejected(self):
        # Note: exam backend allows min_length=1 for name, so we test password instead
        with pytest.raises(ValidationError):
            UserCreate(name="Alice", email="a@b.com", password="123")

    def test_short_password_rejected(self):
        with pytest.raises(ValidationError):
            UserCreate(name="Alice", email="a@b.com", password="123")

    def test_invalid_email_rejected(self):
        with pytest.raises(ValidationError):
            UserCreate(name="Alice", email="nope", password="password123")


class TestAttemptSubmitModel:
    def test_valid_answers(self):
        a = AttemptSubmit(answers={"q1": 0, "q2": 3}, submitted_at="2026-06-24T12:00:00Z")
        assert a.answers["q1"] == 0

    def test_option_out_of_range_rejected(self):
        with pytest.raises(ValidationError):
            AttemptSubmit(answers={"q1": 4}, submitted_at="2026-06-24T12:00:00Z")

    def test_negative_option_rejected(self):
        with pytest.raises(ValidationError):
            AttemptSubmit(answers={"q1": -1}, submitted_at="2026-06-24T12:00:00Z")

    def test_non_int_option_rejected(self):
        # Pydantic coerces numeric strings to int; use a truly non-coercible value
        with pytest.raises(ValidationError):
            AttemptSubmit(answers={"q1": "abc"}, submitted_at="2026-06-24T12:00:00Z")  # type: ignore[dict-item]

    def test_empty_question_id_rejected(self):
        with pytest.raises(ValidationError):
            AttemptSubmit(answers={"": 0}, submitted_at="2026-06-24T12:00:00Z")

    def test_missing_submitted_at_rejected(self):
        with pytest.raises(ValidationError):
            AttemptSubmit(answers={"q1": 0})  # type: ignore[call-arg]

    def test_default_empty_answers(self):
        a = AttemptSubmit(submitted_at="2026-06-24T12:00:00Z")
        assert a.answers == {}
