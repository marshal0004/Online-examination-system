// API client — wraps every backend call, returns unwrapped data, throws on error.

import type {
  ApiEnvelope,
  AttemptInProgressResponse,
  AttemptOut,
  AttemptReviewResponse,
  AuthResponse,
  ExamDetail,
  ExamSummary,
  QuestionForAttempt,
  StartAttemptResponse,
  StatsResponse,
  SubmitAttemptResponse,
} from './types';

const API_BASE =
  process.env.NEXT_PUBLIC_API_BASE || 'http://localhost:8002/api';

const TOKEN_KEY = 'exam_token';
const USER_KEY = 'exam_user';

// ----------------------- token + storage helpers -----------------------

export function getToken(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setToken(token: string): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(TOKEN_KEY, token);
  } catch {
    /* ignore quota errors */
  }
}

export function clearToken(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(TOKEN_KEY);
    window.localStorage.removeItem(USER_KEY);
  } catch {
    /* ignore */
  }
}

export function getStoredUser<T>(): T | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(USER_KEY);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

export function setStoredUser<T>(user: T): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(USER_KEY, JSON.stringify(user));
  } catch {
    /* ignore */
  }
}

// ----------------------- core fetch wrapper -----------------------

export class ApiError extends Error {
  status: number;
  envelope?: ApiEnvelope<unknown>;
  constructor(message: string, status: number, envelope?: ApiEnvelope<unknown>) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.envelope = envelope;
  }
}

async function request<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const headers = new Headers(options.headers || {});
  if (options.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  const token = getToken();
  if (token) headers.set('Authorization', `Bearer ${token}`);

  let res: Response;
  try {
    res = await fetch(`${API_BASE}${path}`, { ...options, headers });
  } catch (err) {
    throw new ApiError(
      `Network error contacting ${API_BASE}${path}: ${
        err instanceof Error ? err.message : 'unknown'
      }`,
      0,
    );
  }

  let envelope: ApiEnvelope<T>;
  try {
    envelope = (await res.json()) as ApiEnvelope<T>;
  } catch {
    throw new ApiError(
      `Bad response from server (status ${res.status})`,
      res.status,
    );
  }

  if (!res.ok || !envelope.success) {
    const msg = envelope.message || `Request failed (${res.status})`;
    throw new ApiError(msg, res.status, envelope as ApiEnvelope<unknown>);
  }
  return envelope.data;
}

// ----------------------- auth -----------------------

export async function registerUser(payload: {
  name: string;
  email: string;
  password: string;
}): Promise<AuthResponse> {
  const data = await request<AuthResponse>('/auth/register', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  setToken(data.token);
  setStoredUser(data.user);
  return data;
}

export async function loginUser(
  email: string,
  password: string,
): Promise<AuthResponse> {
  // Backend uses OAuth2PasswordRequestForm — URL-encoded body.
  const form = new URLSearchParams();
  form.set('username', email);
  form.set('password', password);
  const headers = new Headers({
    'Content-Type': 'application/x-www-form-urlencoded',
  });
  const token = getToken();
  if (token) headers.set('Authorization', `Bearer ${token}`);

  const res = await fetch(`${API_BASE}/auth/login`, {
    method: 'POST',
    headers,
    body: form.toString(),
  });
  let envelope: ApiEnvelope<AuthResponse>;
  try {
    envelope = (await res.json()) as ApiEnvelope<AuthResponse>;
  } catch {
    throw new ApiError(`Bad response from server (status ${res.status})`, res.status);
  }
  if (!res.ok || !envelope.success) {
    throw new ApiError(
      envelope.message || 'Login failed',
      res.status,
      envelope as ApiEnvelope<unknown>,
    );
  }
  setToken(envelope.data.token);
  setStoredUser(envelope.data.user);
  return envelope.data;
}

export async function fetchCurrentUser(): Promise<{
  id: string;
  name: string;
  email: string;
  created_at: string;
}> {
  return request('/auth/me');
}

// ----------------------- stats -----------------------

export async function fetchStats(): Promise<StatsResponse> {
  return request<StatsResponse>('/stats');
}

// ----------------------- exams -----------------------

export async function fetchExams(filters: {
  category?: string;
  difficulty?: string;
  search?: string;
} = {}): Promise<ExamSummary[]> {
  const params = new URLSearchParams();
  if (filters.category) params.set('category', filters.category);
  if (filters.difficulty) params.set('difficulty', filters.difficulty);
  if (filters.search) params.set('search', filters.search);
  const qs = params.toString();
  return request<ExamSummary[]>(qs ? `/exams?${qs}` : '/exams');
}

export async function fetchExamById(id: string): Promise<ExamDetail> {
  return request<ExamDetail>(`/exams/${encodeURIComponent(id)}`);
}

export async function fetchExamQuestions(
  id: string,
): Promise<QuestionForAttempt[]> {
  return request<QuestionForAttempt[]>(
    `/exams/${encodeURIComponent(id)}/questions`,
  );
}

// ----------------------- attempts -----------------------

export async function startAttempt(examId: string): Promise<StartAttemptResponse> {
  return request<StartAttemptResponse>('/attempts', {
    method: 'POST',
    body: JSON.stringify({ exam_id: examId }),
  });
}

export async function submitAttempt(
  attemptId: string,
  answers: Record<string, number>,
  submittedAt: string,
): Promise<SubmitAttemptResponse> {
  return request<SubmitAttemptResponse>(
    `/attempts/${encodeURIComponent(attemptId)}`,
    {
      method: 'PUT',
      body: JSON.stringify({ answers, submitted_at: submittedAt }),
    },
  );
}

export async function getAttempt(
  attemptId: string,
): Promise<AttemptReviewResponse | AttemptInProgressResponse> {
  return request<AttemptReviewResponse | AttemptInProgressResponse>(
    `/attempts/${encodeURIComponent(attemptId)}`,
  );
}

export async function listAttempts(examId?: string): Promise<AttemptOut[]> {
  const qs = examId
    ? `?exam_id=${encodeURIComponent(examId)}&limit=50`
    : '?limit=50';
  return request<AttemptOut[]>(`/attempts${qs}`);
}

export { API_BASE, TOKEN_KEY, USER_KEY };
