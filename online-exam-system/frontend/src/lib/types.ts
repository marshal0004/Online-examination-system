// Type definitions for the Online Examination System frontend.

export interface ApiEnvelope<T> {
  success: boolean;
  data: T;
  message: string;
}

// ----------------------- User / Auth -----------------------

export interface User {
  id: string;
  name: string;
  email: string;
  created_at: string;
}

export interface AuthResponse {
  user: User;
  token: string;
}

// ----------------------- Exam / Question -----------------------

export type Difficulty = 'easy' | 'medium' | 'hard';

export interface ExamSummary {
  id: string;
  name: string;
  description: string;
  category: string;
  duration_minutes: number;
  total_marks: number;
  passing_percentage: number;
  difficulty: Difficulty;
  question_count: number;
}

export interface ExamDetail extends ExamSummary {
  shuffle?: boolean;
  created_at?: string | null;
}

/**
 * Question sent to the client DURING an attempt — correct answer + explanation
 * are intentionally omitted by the backend to prevent cheating.
 */
export interface QuestionForAttempt {
  id: string;
  text: string;
  options: string[];
  marks: number;
  sort_order: number;
}

/**
 * Question shape returned on review AFTER submission — includes correct answer,
 * explanation, and whether the user's selection was correct.
 */
export interface AttemptReviewQuestion {
  id: string;
  text: string;
  options: string[];
  correct_option_index: number;
  selected_option_index: number | null;
  explanation: string | null;
  marks: number;
  is_correct: boolean;
  sort_order: number;
}

// ----------------------- Attempts -----------------------

export type AttemptStatus = 'in_progress' | 'submitted';

export interface AttemptOut {
  id: string;
  user_id: string;
  exam_id: string;
  exam_name?: string | null;
  started_at: string;
  submitted_at?: string | null;
  time_taken_seconds?: number | null;
  answers?: Record<string, number> | null;
  score?: number | null;
  total_marks: number;
  percentage?: number | null;
  passed?: boolean | null;
  status: AttemptStatus;
}

/** Response from POST /api/attempts — start/resume an attempt. */
export interface StartAttemptResponse {
  attempt_id: string;
  exam: ExamDetail;
  questions: QuestionForAttempt[];
}

/** Response from GET /api/attempts/{id} when status='submitted'. */
export interface AttemptReviewResponse {
  attempt: AttemptOut;
  exam: ExamDetail | null;
  questions: AttemptReviewQuestion[];
  correct_count: number;
  wrong_count: number;
  unanswered_count: number;
}

/** Response from GET /api/attempts/{id} when status='in_progress' (resume). */
export interface AttemptInProgressResponse {
  attempt: AttemptOut;
  exam: ExamDetail | null;
  questions: QuestionForAttempt[];
}

/** Response from PUT /api/attempts/{id} — submit answers. */
export interface SubmitAttemptResponse {
  attempt: AttemptOut;
  review: {
    attempt: AttemptOut;
    questions: AttemptReviewQuestion[];
    correct_count: number;
    wrong_count: number;
    unanswered_count: number;
  };
}

// ----------------------- Stats -----------------------

export interface StatsResponse {
  total_exams: number;
  total_questions: number;
  total_attempts: number;
}
