# Online Examination System — Backend

FastAPI + SQLite + JWT backend for an online examination platform: JWT auth,
exam catalog, timed MCQ attempts, and **server-side scoring** with full
per-question review (correct answers + explanations revealed only after
submission).

- **Port:** `8002`
- **Docs URL:** http://localhost:8002/docs
- **Database:** `data/exam.db` (SQLite via aiosqlite — auto-created on first run)
- **Envelope:** every response is `{ "success": bool, "data": <payload>, "message": str }`

---

## Quick start

```bash
cd /home/z/my-project/projects/online-exam-system/backend

# (optional) create a virtualenv
python3 -m venv .venv && source .venv/bin/activate

# install deps
pip install -r requirements.txt

# run (auto-reload)
bash run.sh
# OR
python run.py
```

Server starts on `0.0.0.0:8002`. On first startup the schema is created and
**6 exams (60 questions total)** are seeded automatically. Subsequent starts
are idempotent (no duplicate seed data).

---

## Folder structure

```
backend/
├── app/
│   ├── __init__.py
│   ├── main.py                  # FastAPI app + CORS + lifespan + exception handlers
│   ├── core/
│   │   ├── __init__.py
│   │   ├── config.py            # settings (DB_PATH, JWT_SECRET, PORT=8002)
│   │   ├── security.py          # copied from scripts/_shared/security.py
│   │   ├── db.py                # copied from scripts/_shared/db.py
│   │   └── responses.py         # copied from scripts/_shared/responses.py
│   ├── routers/
│   │   ├── __init__.py
│   │   ├── auth.py              # /api/auth/register, /login, /me
│   │   ├── exams.py             # /api/exams, /api/exams/{id}, /api/exams/{id}/questions
│   │   ├── attempts.py          # /api/attempts (POST/GET) + /api/attempts/{id} (PUT/GET)
│   │   └── stats.py             # /api/stats
│   ├── models/
│   │   ├── __init__.py          # re-exports
│   │   ├── user.py              # UserCreate, UserOut, UserInDB
│   │   ├── exam.py              # Exam, ExamSummary, Question, QuestionForAttempt
│   │   └── attempt.py           # AttemptCreate, AttemptSubmit, AttemptOut, AttemptReview*
│   ├── services/
│   │   ├── __init__.py
│   │   ├── user_service.py      # register, authenticate, lookup
│   │   ├── exam_service.py      # seed_exams_if_empty, list_exams, get_exam, get_questions*
│   │   └── attempt_service.py   # start_attempt, submit_attempt (server-side scoring), get/list
│   └── schemas/
│       └── __init__.py          # SQL DDL (users, exams, questions, attempts)
├── data/                        # SQLite file lands here (auto-created)
│   └── .gitkeep
├── tests/
│   ├── __init__.py
│   └── test_smoke.py            # TestClient + pure-function scoring tests
├── requirements.txt
├── run.sh                       # bash: uvicorn --host 0.0.0.0 --port 8002 --reload
├── run.py                       # python entry: port=8002
└── README.md
```

---

## Endpoints

| # | Method | Path | Auth | Description |
|---|--------|------|------|-------------|
| 1 | GET    | `/`                          | —    | Redirect to `/docs` |
| 2 | GET    | `/api/health`                | —    | Health probe (`{status, service, version}`) |
| 3 | GET    | `/api/stats`                 | —    | System totals: `{total_exams, total_questions, total_attempts}` |
| 4 | GET    | `/api/exams`                 | —    | List exam summaries (filters: `?category=&difficulty=&search=`) |
| 5 | GET    | `/api/exams/{id}`            | —    | Exam metadata (no questions) |
| 6 | GET    | `/api/exams/{id}/questions`  | Bearer | Questions for attempt (NO `correctOptionIndex` / `explanation` — anti-cheat) |
| 7 | POST   | `/api/auth/register`         | —    | Register → `{user, token}` |
| 8 | POST   | `/api/auth/login`            | —    | OAuth2 password flow (username=email) → `{user, token}` |
| 9 | GET    | `/api/auth/me`               | Bearer | Current user profile |
| 10| POST   | `/api/attempts`              | Bearer | Start/resume attempt → `{attempt_id, exam, questions}` |
| 11| PUT    | `/api/attempts/{id}`         | Bearer | Submit answers → server-side score, full review |
| 12| GET    | `/api/attempts/{id}`         | Bearer | Attempt + questions (review if submitted, no-answers if in_progress) |
| 13| GET    | `/api/attempts`              | Bearer | Submitted attempts for current user (`?exam_id=&limit=50`) |

**Total:** 13 endpoints (+ auto-generated `/docs` and `/redoc`).

---

## Curl examples

> **Note:** The bash one-liners below assume `jq` is available for pretty-printing.
> Drop `| jq` if you don't have it.

### 1. Health check

```bash
curl -s http://localhost:8002/api/health | jq
```

### 2. System stats

```bash
curl -s http://localhost:8002/api/stats | jq
```

### 3. List all exams (with optional filters)

```bash
curl -s http://localhost:8002/api/exams | jq
curl -s "http://localhost:8002/api/exams?category=Programming&difficulty=easy" | jq
curl -s "http://localhost:8002/api/exams?search=python" | jq
```

### 4. Get a single exam

```bash
curl -s http://localhost:8002/api/exams/python-basics | jq
```

### 5. Register a new user

```bash
curl -s -X POST http://localhost:8002/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"name":"Test User","email":"test@example.com","password":"password123"}' | jq
```

### 6. Login (OAuth2 password flow)

```bash
curl -s -X POST http://localhost:8002/api/auth/login \
  -d "username=test@example.com" \
  -d "password=password123" | jq
```

### 7. Fetch current user profile

```bash
TOKEN="<paste-token-from-step-5-or-6>"
curl -s -H "Authorization: Bearer $TOKEN" http://localhost:8002/api/auth/me | jq
```

### 8. Get exam questions (auth required — answers hidden)

```bash
curl -s -H "Authorization: Bearer $TOKEN" \
  http://localhost:8002/api/exams/python-basics/questions | jq
# Verify: no `correctOptionIndex` or `explanation` in any question
```

### 9. Start an attempt (returns attempt_id + question list)

```bash
curl -s -X POST http://localhost:8002/api/attempts \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"exam_id":"python-basics"}' | jq

# Save the attempt_id from the response:
ATTEMPT_ID="<paste-attempt_id>"
```

### 10. Submit attempt (server-side scoring)

```bash
curl -s -X PUT http://localhost:8002/api/attempts/$ATTEMPT_ID \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "answers": {
      "py-q1": 1, "py-q2": 1, "py-q3": 2, "py-q4": 1, "py-q5": 2,
      "py-q6": 0, "py-q7": 3, "py-q8": 1, "py-q9": 1, "py-q10": 2
    },
    "submitted_at": "2026-06-24T12:00:00+00:00"
  }' | jq
# Response includes score, percentage, passed, correct/wrong/unanswered counts,
# and per-question review with correct_option_index + explanation.
```

### 11. Get attempt result (full review)

```bash
curl -s -H "Authorization: Bearer $TOKEN" \
  http://localhost:8002/api/attempts/$ATTEMPT_ID | jq
```

### 12. List my attempt history

```bash
curl -s -H "Authorization: Bearer $TOKEN" \
  "http://localhost:8002/api/attempts?limit=50" | jq
```

---

## Database schema

```sql
users          (id, name, email UNIQUE, password_hash, created_at)
exams          (id, name, description, category, duration_minutes,
                total_marks, passing_percentage, difficulty,
                shuffle, created_at)
questions      (id, exam_id, text, options_json, correct_option_index,
                explanation, marks, sort_order)
attempts       (id, user_id, exam_id, started_at, submitted_at,
                time_taken_seconds, answers_json, score, total_marks,
                percentage, passed, status)
```

- `options_json` is a JSON array of exactly 4 strings.
- `answers_json` (on submitted attempts) is a JSON object mapping
  `question_id -> selected_option_index`.
- `passed` is stored as 0/1 integer (SQLite has no native bool).
- All FKs have `ON DELETE CASCADE`.

---

## Scoring logic (server-side, tamper-proof)

The client never tells us the score — we recompute it from the question bank
on every `PUT /api/attempts/{id}`:

```python
def compute_score(questions, answers, passing_pct):
    total = sum(q["marks"] for q in questions)
    score = 0
    for q in questions:
        if str(q["id"]) in answers and answers[str(q["id"])] == q["correct_option_index"]:
            score += q["marks"]
    pct = (score / total * 100) if total else 0
    return score, total, round(pct, 2), pct >= passing_pct
```

- An **unanswered** question scores 0 (but isn't counted as "wrong" — see
  the `unanswered_count` in the review).
- A **wrong** answer scores 0.
- **No negative marking** (kept simple for MVP).

---

## Validation rules

- **Email:** `EmailStr` (RFC-valid).
- **Password:** min 6 chars, max 128.
- **Exam ID:** must exist when starting an attempt (404 otherwise).
- **Answers (PUT body):**
  - Each `question_id` must belong to the exam (else 400).
  - Each `option_index` must be an integer 0–3 (else 422).
- **submitted_at:**
  - Must be a valid ISO 8601 datetime.
  - Must be `>= started_at` (else 400).
  - Must not be more than 1 minute in the future (clock-skew tolerance).
- **Attempt ownership:** `GET`/`PUT /api/attempts/{id}` return 404 if the
  attempt doesn't belong to the current user (no information leak).
- **Double submit:** submitting an already-submitted attempt returns 400.

---

## Seeded exams (6)

| id                       | name                       | category         | difficulty | dur (min) | marks | pass % | # q |
|--------------------------|----------------------------|------------------|------------|-----------|-------|--------|-----|
| `python-basics`          | Python Basics              | Programming      | easy       | 20        | 20    | 40%    | 10  |
| `general-aptitude`       | General Aptitude           | Aptitude         | medium     | 15        | 15    | 40%    | 10  |
| `gk-current-affairs`     | GK & Current Affairs       | General Knowledge| easy       | 10        | 10    | 40%    | 10  |
| `javascript-fundamentals`| JavaScript Fundamentals    | Programming      | medium     | 25        | 25    | 40%    | 15  |
| `reasoning-verbal`       | Reasoning - Verbal         | Aptitude         | hard       | 30        | 30    | 50%    | 15  |
| `web-fundamentals`       | Web Fundamentals           | Programming      | easy       | 15        | 10    | 40%    | 10  |

**Total: 6 exams, 70 questions.**

Question topics covered:
- **Python:** `def`, lists, dicts, loops, exceptions, immutability, indexing.
- **JavaScript:** `var`/`let`/`const`, `==` vs `===`, closures, promises,
  array methods, `typeof`, async/await.
- **Aptitude:** time & work, speed/distance, percentages, ratios,
  simple interest, averages, proportions.
- **GK (2023–2026):** CJI, Olympics 2024, Nobel Peace Prize 2024, G20 2023,
  US President 2025, T20 World Cup 2024 retirements, Chandrayaan-3,
  NATO 2024 expansion, ODI World Cup 2023, 2024 Lok Sabha phases.
- **Reasoning:** analogies, number/letter series, coding-decoding,
  blood relations, odd-one-out.
- **Web Fundamentals:** HTTP methods/status codes, HTML semantics,
  CSS box model, browser storage, CORS, REST, JWT auth.

---

## Question bank authoring guide

To add a new exam, edit `app/services/exam_service.py` and append a dict
to the `SEED_EXAMS` list:

```python
SEED_EXAMS.append({
    "id": "my-new-exam",                  # unique, kebab-case
    "name": "My New Exam",
    "description": "What this exam tests.",
    "category": "Programming",            # or any string
    "duration_minutes": 20,               # 1–180
    "total_marks": 20,                    # must equal sum(question.marks)
    "passing_percentage": 40.0,           # 0–100
    "difficulty": "easy",                 # 'easy' | 'medium' | 'hard'
    "shuffle": False,                     # reserved for future shuffle support
    "questions": [
        {
            "id": "my-q1",                # unique within this exam
            "text": "Question text?",
            "options": ["A", "B", "C", "D"],   # EXACTLY 4 options
            "correct_option_index": 0,    # 0–3
            "explanation": "Why A is correct.",
            "marks": 2,                   # 1 or 2 typically
            "sort_order": 0,              # 0, 1, 2, ...
        },
        # ... 9+ more
    ],
})
```

**Guidelines:**
- Always include `explanation` — it powers the post-submit review.
- `total_marks` MUST equal the sum of all `question.marks`. The schema
  enforces this only loosely (CHECK on `duration_minutes` and
  `correct_option_index`); please double-check.
- `correct_option_index` must be an integer 0–3.
- After editing, delete `data/exam.db` (or just the `exams`/`questions`
  rows) and restart — seeding only runs when the `exams` table is empty.

---

## Configuration

Settings are read from environment variables with sensible defaults:

| Env var           | Default                     | Purpose                              |
|-------------------|-----------------------------|--------------------------------------|
| `EXAM_PORT`       | `8002`                      | Port to bind                         |
| `EXAM_HOST`       | `0.0.0.0`                   | Host to bind                         |
| `EXAM_DB_PATH`    | `data/exam.db`              | SQLite file path                     |
| `EXAM_JWT_SECRET` | random per-process          | JWT signing secret (SET IN PROD!)    |

To run with a custom port and a stable JWT secret:

```bash
EXAM_PORT=8002 EXAM_JWT_SECRET="your-long-random-secret" python run.py
```

---

## Testing

```bash
cd /home/z/my-project/projects/online-exam-system/backend
pip install pytest httpx
python -m pytest tests/test_smoke.py -v
```

The suite covers: health, root redirect, stats, exam listing/filter/search,
exam detail (with `question_count`, no `questions` leak), exam 404,
questions-requires-auth, no-answer-leak in questions, register/login/me,
duplicate email 409, short password 422, full attempt flow (start → submit →
get → list), resume support, unknown question_id 400, double-submit 400,
invalid submitted_at (past) 400, cross-user 404, and 4 pure-function
scoring tests.

---

## Caveats / production notes

- **CORS is wide-open** (`allow_origins=["*"]`, `allow_credentials=False`)
  for dev convenience. In production, restrict to your frontend origin.
- **JWT_SECRET** defaults to a random per-process secret if `EXAM_JWT_SECRET`
  is not set — meaning tokens won't survive a restart in dev. **Set the env
  var in production.**
- **No refresh tokens** (per spec): the access token is valid for 7 days.
- **No negative marking** (per spec).
- **No real-time proctoring** (per spec — out of MVP scope).
- **Shuffle field** is stored but not yet exercised (defaults to `false`).
  Reserved for future per-exam shuffle support.
- **Single-correct MCQs only** — multi-correct is a Phase 2 feature.
- **SQLite** is fine for a single-instance MVP. For multi-instance
  deployment, switch to PostgreSQL (the `app/core/db.py` abstraction
  makes this a one-file change).
