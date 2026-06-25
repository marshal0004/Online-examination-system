"""Exam & Question Pydantic models."""
from __future__ import annotations

from typing import Literal

from pydantic import BaseModel, ConfigDict, Field

Difficulty = Literal["easy", "medium", "hard"]


class Question(BaseModel):
    """Full question (server-side only; never sent to client before submit)."""
    model_config = ConfigDict(from_attributes=True)

    id: str
    exam_id: str
    text: str
    options: list[str] = Field(..., min_length=4, max_length=4)
    correct_option_index: int = Field(..., ge=0, le=3)
    explanation: str | None = None
    marks: int = Field(..., ge=1, le=10)
    sort_order: int = Field(..., ge=0)


class QuestionForAttempt(BaseModel):
    """Question sent to the client during an attempt — answers/explanation
    hidden to prevent cheating before submission."""
    id: str
    text: str
    options: list[str]
    marks: int
    sort_order: int


class ExamSummary(BaseModel):
    """Lightweight exam metadata for listing pages."""
    model_config = ConfigDict(from_attributes=True)

    id: str
    name: str
    description: str
    category: str
    duration_minutes: int
    total_marks: int
    passing_percentage: float
    difficulty: Difficulty
    question_count: int = 0


class Exam(BaseModel):
    """Exam metadata (no questions)."""
    model_config = ConfigDict(from_attributes=True)

    id: str
    name: str
    description: str
    category: str
    duration_minutes: int
    total_marks: int
    passing_percentage: float
    difficulty: Difficulty
    shuffle: bool = False
    question_count: int = 0
    created_at: str | None = None
