"""Exams router: GET /api/exams, GET /api/exams/{id}, GET /api/exams/{id}/questions."""
from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException, Query, status

from app.core.responses import ok
from app.core.security import get_current_user_id
from app.services import exam_service

router = APIRouter(prefix="/api/exams", tags=["exams"])


@router.get("")
async def list_exams(
    category: str | None = Query(None, description="Filter by category (e.g. Programming)"),
    difficulty: str | None = Query(None, description="Filter by difficulty (easy|medium|hard)"),
    search: str | None = Query(None, description="Search in name/description"),
):
    """List exam summaries (metadata only — no questions)."""
    exams = await exam_service.list_exams(
        category=category or None,
        difficulty=difficulty or None,
        search=search or None,
    )
    return ok(
        data=[e.model_dump(mode="json") for e in exams],
        message=f"{len(exams)} exam(s) returned",
    )


@router.get("/{exam_id}")
async def get_exam(exam_id: str):
    """Get full exam metadata (no questions)."""
    exam = await exam_service.get_exam(exam_id)
    if not exam:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Exam '{exam_id}' not found",
        )
    return ok(data=exam.model_dump(mode="json"), message="Exam fetched")


@router.get("/{exam_id}/questions")
async def get_exam_questions(
    exam_id: str,
    user_id: str = Depends(get_current_user_id),
):
    """Get the question list for an exam (no correct answers / explanations).

    Requires Bearer auth so we can audit who is viewing questions.
    The response omits `correct_option_index` and `explanation` to prevent
    cheating before submission.
    """
    exam = await exam_service.get_exam(exam_id)
    if not exam:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Exam '{exam_id}' not found",
        )
    questions = await exam_service.get_questions_for_attempt(exam_id)
    return ok(
        data=[q.model_dump(mode="json") for q in questions],
        message=f"{len(questions)} question(s) returned",
    )
