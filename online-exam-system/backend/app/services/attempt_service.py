"""Attempt service: start, submit (server-side scoring), get, list.

All write operations are parameterised SQL (no f-string interpolation of
user input). Scoring is computed server-side from the question bank —
never trusted from the client.
"""
from __future__ import annotations

import json
import uuid
from datetime import datetime, timedelta, timezone
from typing import Any

from app.core import db as db_module
from app.models.attempt import (
    AttemptOut,
    AttemptReview,
    AttemptReviewQuestion,
)
from app.services import exam_service


# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------

def _now_iso() -> str:
    """ISO 8601 UTC datetime string with timezone info."""
    return datetime.now(timezone.utc).isoformat()


def _parse_iso(dt_str: str) -> datetime:
    """Parse an ISO 8601 string into a timezone-aware datetime.

    Accepts trailing 'Z' (Zulu / UTC) or explicit offset. If the input has
    no timezone, it is assumed to be UTC.
    """
    if not isinstance(dt_str, str) or not dt_str.strip():
        raise ValueError("submitted_at must be a non-empty ISO datetime string")
    s = dt_str.strip()
    if s.endswith("Z"):
        s = s[:-1] + "+00:00"
    dt = datetime.fromisoformat(s)
    if dt.tzinfo is None:
        dt = dt.replace(tzinfo=timezone.utc)
    return dt.astimezone(timezone.utc)


def compute_score(
    questions: list[dict[str, Any]],
    answers: dict[str, int],
    passing_pct: float,
) -> tuple[int, int, float, bool]:
    """Pure scoring function (server-side, tamper-proof).

    Args:
        questions: list of question dicts, each with `id`, `marks`,
            `correct_option_index`.
        answers: dict mapping question_id (str) -> selected option index.
        passing_pct: passing percentage threshold (0-100).

    Returns:
        (score, total_marks, percentage, passed)
    """
    total = sum(q["marks"] for q in questions)
    score = 0
    for q in questions:
        qid = str(q["id"])
        if qid in answers and answers[qid] == q["correct_option_index"]:
            score += q["marks"]
    pct = (score / total * 100) if total else 0
    return score, total, round(pct, 2), pct >= passing_pct


def _row_to_attempt_out(
    row: dict[str, Any],
    exam_name: str | None = None,
) -> AttemptOut:
    answers: dict[str, int] | None = None
    raw = row.get("answers_json")
    if raw:
        try:
            answers = json.loads(raw)
        except (json.JSONDecodeError, TypeError):
            answers = None
    passed_raw = row.get("passed")
    passed = bool(passed_raw) if passed_raw is not None else None
    return AttemptOut(
        id=row["id"],
        user_id=row["user_id"],
        exam_id=row["exam_id"],
        exam_name=exam_name or row.get("exam_name"),
        started_at=row["started_at"],
        submitted_at=row.get("submitted_at"),
        time_taken_seconds=row.get("time_taken_seconds"),
        answers=answers,
        score=row.get("score"),
        total_marks=row["total_marks"],
        percentage=row.get("percentage"),
        passed=passed,
        status=row["status"],
    )


# ---------------------------------------------------------------------------
# Start attempt (with resume support)
# ---------------------------------------------------------------------------

async def start_attempt(
    user_id: str,
    exam_id: str,
) -> dict[str, Any] | None:
    """Start (or resume) an attempt for the given exam.

    If the user already has an in_progress attempt for this exam, return
    that one instead of creating a new one (resume support).

    Returns:
        {attempt_id, exam, questions: QuestionForAttempt[]}
        or None if the exam doesn't exist.
    """
    exam = await exam_service.get_exam(exam_id)
    if not exam:
        return None

    existing = await db_module.fetch_one(
        """
        SELECT * FROM attempts
        WHERE user_id = ? AND exam_id = ? AND status = 'in_progress'
        ORDER BY started_at DESC LIMIT 1
        """,
        (user_id, exam_id),
    )
    if existing:
        attempt_id = existing["id"]
    else:
        attempt_id = uuid.uuid4().hex
        async with db_module.db_transaction() as conn:
            await conn.execute(
                """
                INSERT INTO attempts
                  (id, user_id, exam_id, started_at, total_marks, status)
                VALUES (?, ?, ?, ?, ?, 'in_progress')
                """,
                (attempt_id, user_id, exam_id, _now_iso(), exam.total_marks),
            )
            await conn.commit()

    questions = await exam_service.get_questions_for_attempt(exam_id)
    return {
        "attempt_id": attempt_id,
        "exam": exam.model_dump(mode="json"),
        "questions": [q.model_dump(mode="json") for q in questions],
    }


# ---------------------------------------------------------------------------
# Submit attempt (server-side scoring)
# ---------------------------------------------------------------------------

async def submit_attempt(
    user_id: str,
    attempt_id: str,
    answers: dict[str, int],
    submitted_at_str: str,
) -> dict[str, Any] | None:
    """Submit answers and compute the score server-side.

    Returns:
        {attempt: AttemptOut, review: AttemptReview}
        or None if the attempt doesn't exist or isn't owned by this user.
    Raises:
        ValueError: if the attempt is already submitted, or if the
            submitted_at is invalid (before started_at or more than 1
            minute in the future), or if any answer references a
            question_id that doesn't belong to this exam.
    """
    row = await db_module.fetch_one(
        "SELECT * FROM attempts WHERE id = ?",
        (attempt_id,),
    )
    if not row or row["user_id"] != user_id:
        return None
    if row["status"] == "submitted":
        raise ValueError("Attempt has already been submitted")

    # --- Parse and validate submitted_at ---
    try:
        submitted_at = _parse_iso(submitted_at_str)
    except ValueError as e:
        raise ValueError(str(e))
    started_at = _parse_iso(row["started_at"])
    now_utc = datetime.now(timezone.utc)
    if submitted_at < started_at:
        raise ValueError("submitted_at cannot be earlier than started_at")
    # Allow up to 1 minute of clock skew into the future
    if submitted_at > now_utc + timedelta(minutes=1):
        raise ValueError("submitted_at cannot be more than 1 minute in the future")
    time_taken_seconds = int((submitted_at - started_at).total_seconds())
    if time_taken_seconds < 0:
        time_taken_seconds = 0

    # --- Fetch all questions for this exam (server-side truth) ---
    full_questions = await exam_service.get_questions_full(row["exam_id"])
    if not full_questions:
        raise ValueError("Exam has no questions; cannot submit")

    # --- Validate answer keys belong to this exam ---
    valid_qids = {q.id for q in full_questions}
    unknown_keys = [k for k in answers.keys() if k not in valid_qids]
    if unknown_keys:
        raise ValueError(
            f"Answers contain unknown question_id(s) for this exam: {unknown_keys}"
        )

    # --- Compute score (pure function) ---
    q_dicts = [
        {
            "id": q.id,
            "marks": q.marks,
            "correct_option_index": q.correct_option_index,
        }
        for q in full_questions
    ]
    score, total_marks, percentage, passed = compute_score(
        q_dicts, answers, await _get_passing_percentage(row["exam_id"])
    )

    # --- Persist ---
    answers_json = json.dumps(answers)
    passed_int = 1 if passed else 0
    async with db_module.db_transaction() as conn:
        await conn.execute(
            """
            UPDATE attempts
            SET submitted_at = ?, time_taken_seconds = ?, answers_json = ?,
                score = ?, percentage = ?, passed = ?, status = 'submitted'
            WHERE id = ?
            """,
            (
                submitted_at.isoformat(),
                time_taken_seconds,
                answers_json,
                score,
                percentage,
                passed_int,
                attempt_id,
            ),
        )
        await conn.commit()

    # --- Build response with full review ---
    updated_row = await db_module.fetch_one(
        "SELECT * FROM attempts WHERE id = ?",
        (attempt_id,),
    )
    if not updated_row:
        raise RuntimeError("Failed to read back submitted attempt")

    exam = await exam_service.get_exam(row["exam_id"])
    exam_name = exam.name if exam else None
    attempt_out = _row_to_attempt_out(updated_row, exam_name=exam_name)

    # Build per-question review
    review_questions: list[AttemptReviewQuestion] = []
    correct_count = 0
    wrong_count = 0
    unanswered_count = 0
    for q in full_questions:
        selected = answers.get(q.id)
        is_correct = selected is not None and selected == q.correct_option_index
        if selected is None:
            unanswered_count += 1
        elif is_correct:
            correct_count += 1
        else:
            wrong_count += 1
        review_questions.append(
            AttemptReviewQuestion(
                id=q.id,
                text=q.text,
                options=q.options,
                correct_option_index=q.correct_option_index,
                selected_option_index=selected,
                explanation=q.explanation,
                marks=q.marks,
                is_correct=is_correct,
                sort_order=q.sort_order,
            )
        )

    review = AttemptReview(
        attempt=attempt_out,
        questions=review_questions,
        correct_count=correct_count,
        wrong_count=wrong_count,
        unanswered_count=unanswered_count,
    )
    return {"attempt": attempt_out, "review": review}


async def _get_passing_percentage(exam_id: str) -> float:
    """Fetch the exam's passing_percentage; default to 40.0 if missing."""
    row = await db_module.fetch_one(
        "SELECT passing_percentage FROM exams WHERE id = ?",
        (exam_id,),
    )
    return float(row["passing_percentage"]) if row else 40.0


# ---------------------------------------------------------------------------
# Get attempt (with full review if submitted)
# ---------------------------------------------------------------------------

async def get_attempt(
    user_id: str,
    attempt_id: str,
) -> dict[str, Any] | None:
    """Get a single attempt.

    If status='submitted', the response includes the per-question review
    (correct answers, explanations, selected answers, is_correct flags,
    and correct/wrong/unanswered counts).

    If status='in_progress', the response includes the question list
    WITHOUT correct answers (QuestionForAttempt[]) so the client can
    resume taking the exam without cheating.

    Returns:
        {
            attempt: AttemptOut,
            questions: QuestionForAttempt[] | AttemptReviewQuestion[],
            correct_count?: int,
            wrong_count?: int,
            unanswered_count?: int,
            exam?: Exam,
        }
        or None if not found / not owned by user.
    """
    row = await db_module.fetch_one(
        "SELECT * FROM attempts WHERE id = ?",
        (attempt_id,),
    )
    if not row or row["user_id"] != user_id:
        return None

    exam = await exam_service.get_exam(row["exam_id"])
    exam_name = exam.name if exam else None
    attempt_out = _row_to_attempt_out(row, exam_name=exam_name)

    if row["status"] == "submitted":
        full_questions = await exam_service.get_questions_full(row["exam_id"])
        answers: dict[str, int] = {}
        if row.get("answers_json"):
            try:
                answers = json.loads(row["answers_json"])
            except (json.JSONDecodeError, TypeError):
                answers = {}

        review_questions: list[AttemptReviewQuestion] = []
        correct_count = 0
        wrong_count = 0
        unanswered_count = 0
        for q in full_questions:
            selected = answers.get(q.id)
            is_correct = selected is not None and selected == q.correct_option_index
            if selected is None:
                unanswered_count += 1
            elif is_correct:
                correct_count += 1
            else:
                wrong_count += 1
            review_questions.append(
                AttemptReviewQuestion(
                    id=q.id,
                    text=q.text,
                    options=q.options,
                    correct_option_index=q.correct_option_index,
                    selected_option_index=selected,
                    explanation=q.explanation,
                    marks=q.marks,
                    is_correct=is_correct,
                    sort_order=q.sort_order,
                )
            )
        return {
            "attempt": attempt_out,
            "exam": exam.model_dump(mode="json") if exam else None,
            "questions": [q.model_dump(mode="json") for q in review_questions],
            "correct_count": correct_count,
            "wrong_count": wrong_count,
            "unanswered_count": unanswered_count,
        }

    # in_progress: return questions WITHOUT answers
    questions_for_attempt = await exam_service.get_questions_for_attempt(row["exam_id"])
    return {
        "attempt": attempt_out,
        "exam": exam.model_dump(mode="json") if exam else None,
        "questions": [q.model_dump(mode="json") for q in questions_for_attempt],
    }


# ---------------------------------------------------------------------------
# List attempts (submitted only, sorted by submitted_at DESC)
# ---------------------------------------------------------------------------

async def list_attempts(
    user_id: str,
    exam_id: str | None = None,
    limit: int = 50,
) -> list[AttemptOut]:
    """List submitted attempts for the current user, newest first."""
    limit = max(1, min(int(limit), 200))  # clamp 1..200
    sql = """
        SELECT a.*, e.name AS exam_name
        FROM attempts a
        LEFT JOIN exams e ON e.id = a.exam_id
        WHERE a.user_id = ? AND a.status = 'submitted'
    """
    params: list[Any] = [user_id]
    if exam_id:
        sql += " AND a.exam_id = ?"
        params.append(exam_id)
    sql += " ORDER BY a.submitted_at DESC LIMIT ?"
    params.append(limit)

    rows = await db_module.fetch_all(sql, tuple(params))
    return [_row_to_attempt_out(r) for r in rows]
