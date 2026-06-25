"""Attempts router.

- POST   /api/attempts         (start/resume attempt; requires auth)
- PUT    /api/attempts/{id}    (submit answers; server-side scoring; requires auth)
- GET    /api/attempts/{id}    (review or in-progress state; requires auth)
- GET    /api/attempts         (history; submitted only; requires auth)
"""
from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException, Query, status

from app.core.responses import ok
from app.core.security import get_current_user_id
from app.models.attempt import AttemptCreate, AttemptSubmit
from app.services import attempt_service

router = APIRouter(prefix="/api/attempts", tags=["attempts"])


@router.post("", status_code=status.HTTP_201_CREATED)
async def start_attempt(
    payload: AttemptCreate,
    user_id: str = Depends(get_current_user_id),
):
    """Start (or resume) an attempt for an exam.

    If the user already has an in_progress attempt for this exam, that
    attempt is returned (resume support). Otherwise a new attempt is
    created.

    Returns {attempt_id, exam, questions: QuestionForAttempt[]}.
    """
    result = await attempt_service.start_attempt(user_id, payload.exam_id)
    if result is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Exam '{payload.exam_id}' not found",
        )
    return ok(
        data=result,
        message="Attempt started",
        status_code=201,
    )


@router.put("/{attempt_id}")
async def submit_attempt(
    attempt_id: str,
    payload: AttemptSubmit,
    user_id: str = Depends(get_current_user_id),
):
    """Submit answers for an attempt. Score is computed server-side.

    Returns {attempt: AttemptOut, review: AttemptReview}.
    """
    try:
        result = await attempt_service.submit_attempt(
            user_id=user_id,
            attempt_id=attempt_id,
            answers=payload.answers,
            submitted_at_str=payload.submitted_at,
        )
    except ValueError as e:
        # Already submitted OR invalid submitted_at OR unknown question_id
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(e),
        )
    if result is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Attempt not found or not owned by current user",
        )
    return ok(
        data={
            "attempt": result["attempt"].model_dump(mode="json"),
            "review": result["review"].model_dump(mode="json"),
        },
        message="Attempt submitted",
    )


@router.get("/{attempt_id}")
async def get_attempt(
    attempt_id: str,
    user_id: str = Depends(get_current_user_id),
):
    """Get a single attempt.

    If status='submitted', the response includes per-question review
    (correct answers, explanations, selected answers, is_correct, counts).

    If status='in_progress', the response includes the question list
    WITHOUT correct answers so the client can resume taking the exam.
    """
    result = await attempt_service.get_attempt(user_id, attempt_id)
    if result is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Attempt not found or not owned by current user",
        )
    return ok(data=result, message="Attempt fetched")


@router.get("")
async def list_attempts(
    exam_id: str | None = Query(None, description="Filter by exam id"),
    limit: int = Query(50, ge=1, le=200, description="Max attempts to return"),
    user_id: str = Depends(get_current_user_id),
):
    """List submitted attempts for the current user, newest first."""
    attempts = await attempt_service.list_attempts(
        user_id=user_id,
        exam_id=exam_id or None,
        limit=limit,
    )
    return ok(
        data=[a.model_dump(mode="json") for a in attempts],
        message=f"{len(attempts)} attempt(s) returned",
    )
