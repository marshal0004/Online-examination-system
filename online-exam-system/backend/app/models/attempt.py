"""Attempt-related Pydantic models."""
from __future__ import annotations

from pydantic import BaseModel, ConfigDict, Field, model_validator


class AttemptCreate(BaseModel):
    """Request body for POST /api/attempts (start)."""
    exam_id: str = Field(..., min_length=1, description="Exam ID to start")


class AttemptSubmit(BaseModel):
    """Request body for PUT /api/attempts/{id} (submit answers).

    `answers` is a map of question_id -> selected option index (0-3).
    `submitted_at` is an ISO datetime string provided by the client.
    """
    answers: dict[str, int] = Field(default_factory=dict)
    submitted_at: str = Field(..., description="ISO datetime when user submitted")

    @model_validator(mode="after")
    def _validate_options(self) -> "AttemptSubmit":
        for qid, opt in self.answers.items():
            if not isinstance(qid, str) or not qid:
                raise ValueError(f"Invalid question_id in answers: {qid!r}")
            if not isinstance(opt, int) or opt < 0 or opt > 3:
                raise ValueError(
                    f"Option index for {qid!r} must be an integer 0-3, got {opt!r}"
                )
        return self


class AttemptOut(BaseModel):
    """Attempt response (returned by GET /api/attempts/{id} and PUT)."""
    model_config = ConfigDict(from_attributes=True)

    id: str
    user_id: str
    exam_id: str
    exam_name: str | None = None
    started_at: str
    submitted_at: str | None = None
    time_taken_seconds: int | None = None
    answers: dict[str, int] | None = None
    score: int | None = None
    total_marks: int
    percentage: float | None = None
    passed: bool | None = None
    status: str  # in_progress | submitted


class AttemptReviewQuestion(BaseModel):
    """A single question with full review info (used after submission)."""
    id: str
    text: str
    options: list[str]
    correct_option_index: int
    selected_option_index: int | None = None
    explanation: str | None = None
    marks: int
    is_correct: bool
    sort_order: int


class AttemptReview(BaseModel):
    """Full attempt review including per-question breakdown (after submit)."""
    attempt: AttemptOut
    questions: list[AttemptReviewQuestion]
    correct_count: int
    wrong_count: int
    unanswered_count: int


class AttemptListResponse(BaseModel):
    """List of submitted attempts for the current user."""
    attempts: list[AttemptOut]
    total: int
