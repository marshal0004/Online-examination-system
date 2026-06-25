"""Stats router: GET /api/stats — system-wide totals."""
from __future__ import annotations

from fastapi import APIRouter

from app.core.responses import ok
from app.services import exam_service

router = APIRouter(prefix="/api", tags=["stats"])


@router.get("/stats")
async def stats():
    """Return system-wide totals:
    {total_exams, total_questions, total_attempts}.
    """
    data = await exam_service.get_total_stats()
    return ok(data=data, message="Stats fetched")
