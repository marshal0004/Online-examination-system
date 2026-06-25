'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  ChevronRight,
  Flag,
  LayoutGrid,
  LogIn,
  Send,
  X,
} from 'lucide-react';
import { startAttempt, submitAttempt } from '@/lib/api';
import { useAuth } from '@/hooks/useAuth';
import type {
  ExamDetail,
  QuestionForAttempt,
  StartAttemptResponse,
} from '@/lib/types';
import QuestionView from '@/components/QuestionView';
import QuestionPalette from '@/components/QuestionPalette';
import Timer from '@/components/Timer';
import SubmitDialog from '@/components/SubmitDialog';

interface PageProps {
  params: { examId: string };
}

interface AttemptState {
  attemptId: string;
  exam: ExamDetail;
  questions: QuestionForAttempt[];
  answers: Record<string, number>;
  flagged: string[];
  currentIndex: number;
  endTime: number; // epoch-ms
}

const STATE_KEY_PREFIX = 'exam_attempt_state_';

function loadState(attemptId: string): AttemptState | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(STATE_KEY_PREFIX + attemptId);
    if (!raw) return null;
    return JSON.parse(raw) as AttemptState;
  } catch {
    return null;
  }
}

function saveState(state: AttemptState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(
      STATE_KEY_PREFIX + state.attemptId,
      JSON.stringify(state),
    );
  } catch {
    /* ignore quota errors */
  }
}

function clearState(attemptId: string): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(STATE_KEY_PREFIX + attemptId);
  } catch {
    /* ignore */
  }
}

export default function TakeExamPage({ params }: PageProps) {
  const router = useRouter();
  const { isReady, isAuthenticated } = useAuth();

  const [state, setState] = useState<AttemptState | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [submitDialogOpen, setSubmitDialogOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false); // mobile drawer
  const [toast, setToast] = useState<string | null>(null);

  // Refs that the timer's onExpire can read without going stale:
  const stateRef = useRef<AttemptState | null>(null);
  stateRef.current = state;
  const isSubmittingRef = useRef(false);
  isSubmittingRef.current = isSubmitting;

  // ----------------------- auth guard -----------------------
  useEffect(() => {
    if (!isReady) return;
    if (!isAuthenticated) {
      router.replace(
        `/login?redirect=${encodeURIComponent(`/exams/${params.examId}/take`)}`,
      );
    }
  }, [isReady, isAuthenticated, router, params.examId]);

  // ----------------------- start / resume attempt -----------------------
  useEffect(() => {
    if (!isReady || !isAuthenticated) return;
    let mounted = true;

    (async () => {
      try {
        const resp: StartAttemptResponse = await startAttempt(params.examId);
        if (!mounted) return;

        // Try to resume from localStorage (client-side persistence — the
        // backend doesn't store answers until submission).
        const saved = loadState(resp.attempt_id);
        if (saved && saved.endTime > Date.now() && saved.questions.length === resp.questions.length) {
          setState(saved);
        } else {
          const endTime = Date.now() + resp.exam.duration_minutes * 60 * 1000;
          const fresh: AttemptState = {
            attemptId: resp.attempt_id,
            exam: resp.exam,
            questions: resp.questions,
            answers: {},
            flagged: [],
            currentIndex: 0,
            endTime,
          };
          setState(fresh);
          saveState(fresh);
        }
      } catch (err) {
        if (mounted) {
          setError(
            err instanceof Error
              ? err.message
              : 'Failed to start the exam. Please try again.',
          );
        }
      } finally {
        if (mounted) setLoading(false);
      }
    })();

    return () => {
      mounted = false;
    };
  }, [isReady, isAuthenticated, params.examId]);

  // ----------------------- persist on state change -----------------------
  useEffect(() => {
    if (state) saveState(state);
  }, [state]);

  // ----------------------- beforeunload warning -----------------------
  useEffect(() => {
    const handler = (e: BeforeUnloadEvent) => {
      if (state && !isSubmitting) {
        // Browsers ignore custom messages but require preventDefault().
        e.preventDefault();
        e.returnValue = '';
      }
    };
    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, [state, isSubmitting]);

  // ----------------------- submit logic -----------------------
  const doSubmit = useCallback(
    async (isAuto = false) => {
      const current = stateRef.current;
      if (!current || isSubmittingRef.current) return;
      setIsSubmitting(true);
      try {
        const submittedAt = new Date().toISOString();
        await submitAttempt(current.attemptId, current.answers, submittedAt);
        clearState(current.attemptId);
        // Disable beforeunload handler before navigating.
        if (typeof window !== 'undefined') {
          window.removeEventListener('beforeunload', () => {});
        }
        router.replace(
          `/exams/${params.examId}/result?attempt_id=${current.attemptId}`,
        );
      } catch (err) {
        setIsSubmitting(false);
        const msg =
          err instanceof Error
            ? err.message
            : 'Submission failed. Please try again.';
        setToast(isAuto ? `Auto-submit failed: ${msg}` : msg);
        // Auto-dismiss after 5s
        window.setTimeout(() => setToast(null), 5000);
      }
    },
    [router, params.examId],
  );

  // Stable callback for the timer's onExpire — never recreates.
  const handleTimerExpire = useCallback(() => {
    void doSubmit(true);
  }, [doSubmit]);

  // ----------------------- state mutators -----------------------
  const updateState = useCallback(
    (updater: (prev: AttemptState) => AttemptState) => {
      setState((prev) => (prev ? updater(prev) : prev));
    },
    [],
  );

  const selectOption = useCallback(
    (optionIndex: number) => {
      updateState((prev) => {
        if (!prev) return prev;
        const q = prev.questions[prev.currentIndex];
        if (!q) return prev;
        return {
          ...prev,
          answers: { ...prev.answers, [q.id]: optionIndex },
        };
      });
    },
    [updateState],
  );

  const toggleFlag = useCallback(() => {
    updateState((prev) => {
      if (!prev) return prev;
      const q = prev.questions[prev.currentIndex];
      if (!q) return prev;
      const flagged = new Set(prev.flagged);
      if (flagged.has(q.id)) flagged.delete(q.id);
      else flagged.add(q.id);
      return { ...prev, flagged: Array.from(flagged) };
    });
  }, [updateState]);

  const gotoIndex = useCallback(
    (index: number) => {
      updateState((prev) => {
        if (!prev) return prev;
        const clamped = Math.max(0, Math.min(index, prev.questions.length - 1));
        return { ...prev, currentIndex: clamped };
      });
      setPaletteOpen(false);
    },
    [updateState],
  );

  const next = useCallback(() => gotoIndex(state?.currentIndex ?? 0), [gotoIndex, state?.currentIndex]);
  const prev = useCallback(() => gotoIndex((state?.currentIndex ?? 0) - 1), [gotoIndex, state?.currentIndex]);

  // ----------------------- keyboard nav -----------------------
  useEffect(() => {
    if (!state) return;
    const handler = (e: KeyboardEvent) => {
      // Don't hijack typing in inputs.
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')
      ) {
        return;
      }
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        next();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        prev();
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [state, next, prev]);

  // ----------------------- derived values -----------------------
  const flaggedSet = useMemo(
    () => new Set(state?.flagged ?? []),
    [state?.flagged],
  );
  const questionIds = useMemo(
    () => (state?.questions ?? []).map((q) => q.id),
    [state?.questions],
  );

  const answeredCount = state ? Object.keys(state.answers).length : 0;
  const flaggedCount = state ? state.flagged.length : 0;

  const durationSeconds = state
    ? Math.max(0, Math.ceil((state.endTime - Date.now()) / 1000))
    : 0;

  // ----------------------- render -----------------------

  // Loading gate
  if (!isReady || loading) {
    return (
      <div className="mx-auto flex max-w-3xl flex-col items-center justify-center px-4 py-20 sm:px-6">
        <div className="h-12 w-12 animate-spin rounded-full border-4 border-brand-200 border-t-brand-600" />
        <p className="mt-4 text-sm text-slate-600">
          Preparing your exam…
        </p>
      </div>
    );
  }

  // Auth gate (post-ready)
  if (!isAuthenticated) {
    return (
      <div className="mx-auto max-w-md px-4 py-12 sm:px-6">
        <div className="rounded-lg border border-amber-200 bg-amber-50 p-6 text-center">
          <LogIn className="mx-auto h-10 w-10 text-amber-600" aria-hidden="true" />
          <h1 className="mt-3 text-lg font-bold text-amber-800">
            Login required
          </h1>
          <p className="mt-2 text-sm text-amber-700">
            You need to be logged in to take an exam.
          </p>
          <Link
            href={`/login?redirect=${encodeURIComponent(`/exams/${params.examId}/take`)}`}
            className="mt-4 inline-flex items-center gap-1.5 rounded-md bg-amber-600 px-4 py-2 text-sm font-semibold text-white hover:bg-amber-700"
          >
            <LogIn className="h-4 w-4" aria-hidden="true" />
            Go to login
          </Link>
        </div>
      </div>
    );
  }

  // Error gate
  if (error || !state) {
    return (
      <div className="mx-auto max-w-md px-4 py-12 sm:px-6">
        <div className="rounded-lg border border-rose-200 bg-rose-50 p-6 text-center">
          <AlertCircle className="mx-auto h-10 w-10 text-rose-600" aria-hidden="true" />
          <h1 className="mt-3 text-lg font-bold text-rose-800">
            Couldn&apos;t start the exam
          </h1>
          <p className="mt-2 text-sm text-rose-700">
            {error ?? 'Unknown error.'}
          </p>
          <Link
            href={`/exams/${params.examId}`}
            className="mt-4 inline-flex items-center gap-1.5 rounded-md bg-rose-600 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-700"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to exam intro
          </Link>
        </div>
      </div>
    );
  }

  const currentQuestion = state.questions[state.currentIndex];
  const isLast = state.currentIndex === state.questions.length - 1;
  const isFirst = state.currentIndex === 0;
  const selectedOption = currentQuestion
    ? state.answers[currentQuestion.id] ?? null
    : null;
  const isCurrentFlagged = currentQuestion
    ? flaggedSet.has(currentQuestion.id)
    : false;

  return (
    <div className="flex min-h-screen flex-col bg-slate-50">
      {/* Top bar */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white shadow-sm">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 px-4 py-3 sm:px-6 lg:px-8">
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-slate-900">
              {state.exam.name}
            </p>
            <p className="text-xs text-slate-500">
              {state.exam.category} ·{' '}
              {answeredCount}/{state.questions.length} answered
            </p>
          </div>

          <Timer
            durationSeconds={durationSeconds}
            onExpire={handleTimerExpire}
          />

          <button
            type="button"
            onClick={() => setSubmitDialogOpen(true)}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-md bg-brand-600 px-3 py-1.5 text-sm font-semibold text-white shadow-sm hover:bg-brand-700 sm:px-4"
          >
            <Send className="h-4 w-4" aria-hidden="true" />
            <span className="hidden sm:inline">Submit</span>
          </button>

          {/* Mobile palette toggle */}
          <button
            type="button"
            onClick={() => setPaletteOpen(true)}
            aria-label="Open question palette"
            className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 lg:hidden"
          >
            <LayoutGrid className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>
      </header>

      {/* Main content area */}
      <div className="mx-auto flex w-full max-w-7xl flex-1 flex-col px-4 py-6 sm:px-6 lg:flex-row lg:gap-6 lg:px-8">
        {/* Question area */}
        <main className="flex-1">
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-8">
            <QuestionView
              question={currentQuestion}
              questionNumber={state.currentIndex + 1}
              totalQuestions={state.questions.length}
              selectedOption={selectedOption}
              isFlagged={isCurrentFlagged}
              onSelectOption={selectOption}
              onToggleFlag={toggleFlag}
            />

            {/* Bottom nav */}
            <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-5">
              <button
                type="button"
                onClick={prev}
                disabled={isFirst}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                Previous
              </button>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={toggleFlag}
                  aria-pressed={isCurrentFlagged}
                  className={
                    'inline-flex min-h-[44px] items-center gap-1.5 rounded-md border px-3 py-2 text-sm font-medium transition-colors ' +
                    (isCurrentFlagged
                      ? 'border-amber-300 bg-amber-50 text-amber-800'
                      : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50')
                  }
                >
                  <Flag
                    className={
                      'h-4 w-4 ' +
                      (isCurrentFlagged ? 'fill-amber-500 text-amber-600' : '')
                    }
                    aria-hidden="true"
                  />
                  <span className="hidden sm:inline">
                    {isCurrentFlagged ? 'Unflag' : 'Flag'}
                  </span>
                </button>

                {isLast ? (
                  <button
                    type="button"
                    onClick={() => setSubmitDialogOpen(true)}
                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded-md bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700"
                  >
                    <Send className="h-4 w-4" aria-hidden="true" />
                    Submit Exam
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={next}
                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded-md bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700"
                  >
                    Next
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Mobile palette shortcut bar */}
          <div className="mt-3 flex items-center justify-between rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm text-slate-600 lg:hidden">
            <span>
              Q <strong className="text-slate-900">{state.currentIndex + 1}</strong>{' '}
              / {state.questions.length}
            </span>
            <button
              type="button"
              onClick={() => setPaletteOpen(true)}
              className="inline-flex items-center gap-1.5 font-medium text-brand-700"
            >
              Palette
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </main>

        {/* Desktop palette sidebar */}
        <aside className="hidden w-80 flex-shrink-0 lg:block">
          <div className="sticky top-24">
            <QuestionPalette
              total={state.questions.length}
              currentIndex={state.currentIndex}
              answers={state.answers}
              flagged={flaggedSet}
              questionIds={questionIds}
              onJump={gotoIndex}
            />
          </div>
        </aside>
      </div>

      {/* Mobile palette drawer */}
      {paletteOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Question palette"
          className="fixed inset-0 z-40 lg:hidden"
        >
          <button
            type="button"
            aria-label="Close palette"
            className="absolute inset-0 bg-slate-900/40"
            onClick={() => setPaletteOpen(false)}
            tabIndex={-1}
          />
          <div className="animate-slide-in-right absolute right-0 top-0 h-full w-80 max-w-[85vw] overflow-y-auto bg-white p-4 shadow-xl">
            <div className="mb-2 flex items-center justify-between">
              <h2 className="text-sm font-semibold text-slate-800">
                Questions
              </h2>
              <button
                type="button"
                onClick={() => setPaletteOpen(false)}
                aria-label="Close"
                className="rounded-md p-1 text-slate-500 hover:bg-slate-100"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>
            <QuestionPalette
              total={state.questions.length}
              currentIndex={state.currentIndex}
              answers={state.answers}
              flagged={flaggedSet}
              questionIds={questionIds}
              onJump={gotoIndex}
              onClose={() => setPaletteOpen(false)}
            />
          </div>
        </div>
      )}

      {/* Submit dialog */}
      <SubmitDialog
        open={submitDialogOpen}
        total={state.questions.length}
        answeredCount={answeredCount}
        flaggedCount={flaggedCount}
        isSubmitting={isSubmitting}
        onConfirm={() => void doSubmit(false)}
        onCancel={() => setSubmitDialogOpen(false)}
      />

      {/* Toast */}
      {toast && (
        <div
          role="alert"
          className="fixed bottom-4 left-1/2 z-50 -translate-x-1/2 rounded-md bg-rose-600 px-4 py-2 text-sm font-medium text-white shadow-lg"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
