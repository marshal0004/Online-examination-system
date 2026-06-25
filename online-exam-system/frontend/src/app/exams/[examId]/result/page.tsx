'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { AlertCircle, ArrowLeft, Loader2 } from 'lucide-react';
import { getAttempt } from '@/lib/api';
import { useAuth } from '@/hooks/useAuth';
import ResultSummary from '@/components/ResultSummary';
import ReviewItem from '@/components/ReviewItem';
import type {
  AttemptReviewResponse,
} from '@/lib/types';

interface PageProps {
  params: { examId: string };
}

export default function ResultPage({ params }: PageProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const attemptId = searchParams.get('attempt_id');
  const { isReady, isAuthenticated } = useAuth();

  const [data, setData] = useState<AttemptReviewResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Auth guard
  useEffect(() => {
    if (!isReady) return;
    if (!isAuthenticated) {
      router.replace(
        `/login?redirect=${encodeURIComponent(
          `/exams/${params.examId}/result?attempt_id=${attemptId ?? ''}`,
        )}`,
      );
    }
  }, [isReady, isAuthenticated, router, params.examId, attemptId]);

  useEffect(() => {
    if (!isReady || !isAuthenticated || !attemptId) {
      if (isReady && !attemptId) {
        setError('No attempt_id in URL.');
        setLoading(false);
      }
      return;
    }
    let mounted = true;
    (async () => {
      try {
        const resp = await getAttempt(attemptId);
        if (!mounted) return;
        // If the attempt is still in_progress, the user shouldn't be on this
        // page — redirect back to take.
        if (resp.attempt.status === 'in_progress') {
          router.replace(`/exams/${params.examId}/take`);
          return;
        }
        // Shape narrow: only the "submitted" branch has review fields.
        setData(resp as AttemptReviewResponse);
      } catch (err) {
        if (mounted) {
          setError(
            err instanceof Error
              ? err.message
              : 'Failed to load the result. Please try again.',
          );
        }
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, [isReady, isAuthenticated, attemptId, router, params.examId]);

  if (!isReady || loading) {
    return (
      <div className="mx-auto flex max-w-3xl flex-col items-center justify-center px-4 py-20 sm:px-6">
        <Loader2 className="h-10 w-10 animate-spin text-brand-600" aria-hidden="true" />
        <p className="mt-3 text-sm text-slate-600">Loading your result…</p>
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="mx-auto max-w-md px-4 py-12 sm:px-6">
        <div className="rounded-lg border border-amber-200 bg-amber-50 p-6 text-center">
          <h1 className="text-lg font-bold text-amber-800">Login required</h1>
          <p className="mt-2 text-sm text-amber-700">
            Redirecting you to login…
          </p>
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="mx-auto max-w-md px-4 py-12 sm:px-6">
        <div className="rounded-lg border border-rose-200 bg-rose-50 p-6 text-center">
          <AlertCircle className="mx-auto h-10 w-10 text-rose-600" aria-hidden="true" />
          <h1 className="mt-3 text-lg font-bold text-rose-800">
            Couldn&apos;t load your result
          </h1>
          <p className="mt-2 text-sm text-rose-700">
            {error ?? 'Unknown error.'}
          </p>
          <Link
            href="/history"
            className="mt-4 inline-flex items-center gap-1.5 rounded-md bg-rose-600 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-700"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            View history
          </Link>
        </div>
      </div>
    );
  }

  // Sort questions by sort_order for stable display
  const sortedQuestions = [...data.questions].sort(
    (a, b) => a.sort_order - b.sort_order,
  );

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
      <nav aria-label="Breadcrumb" className="mb-4">
        <Link
          href="/exams"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-brand-700"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to Exams
        </Link>
      </nav>

      <ResultSummary
        attempt={data.attempt}
        correctCount={data.correct_count}
        wrongCount={data.wrong_count}
        unansweredCount={data.unanswered_count}
        examId={params.examId}
        examName={data.exam?.name ?? data.attempt.exam_name}
      />

      {/* Per-question review */}
      <section
        aria-labelledby="review-heading"
        className="mt-10"
      >
        <h2
          id="review-heading"
          className="text-2xl font-bold text-slate-900 sm:text-3xl"
        >
          Review your answers
        </h2>
        <p className="mt-1 text-sm text-slate-600">
          Each question is shown with your answer (highlighted), the correct
          answer, and an explanation.
        </p>

        <ol className="mt-6 space-y-5">
          {sortedQuestions.map((q, idx) => (
            <li key={q.id}>
              <ReviewItem question={q} questionNumber={idx + 1} />
            </li>
          ))}
        </ol>
      </section>

      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link
          href={`/exams/${params.examId}/take`}
          className="inline-flex min-h-[44px] items-center justify-center rounded-md bg-brand-600 px-5 py-2 text-sm font-semibold text-white hover:bg-brand-700"
        >
          Retake Exam
        </Link>
        <Link
          href="/exams"
          className="inline-flex min-h-[44px] items-center justify-center rounded-md border border-slate-300 bg-white px-5 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
        >
          Back to Exams
        </Link>
        <Link
          href="/history"
          className="inline-flex min-h-[44px] items-center justify-center rounded-md border border-slate-300 bg-white px-5 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
        >
          View History
        </Link>
      </div>
    </div>
  );
}
