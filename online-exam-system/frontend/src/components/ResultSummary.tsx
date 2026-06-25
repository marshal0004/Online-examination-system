'use client';

import Link from 'next/link';
import {
  CheckCircle2,
  Clock,
  FileQuestion,
  RotateCcw,
  Trophy,
  XCircle,
} from 'lucide-react';
import type { AttemptOut } from '@/lib/types';
import { cn, formatSeconds } from '@/lib/utils';

interface ResultSummaryProps {
  attempt: AttemptOut;
  correctCount: number;
  wrongCount: number;
  unansweredCount: number;
  examId: string;
  examName?: string | null;
}

export default function ResultSummary({
  attempt,
  correctCount,
  wrongCount,
  unansweredCount,
  examId,
  examName,
}: ResultSummaryProps) {
  const percentage =
    attempt.percentage != null ? Math.round(attempt.percentage) : 0;
  const passed = attempt.passed === true;
  const score = attempt.score ?? 0;
  const totalMarks = attempt.total_marks ?? 0;
  const timeTaken = attempt.time_taken_seconds ?? 0;

  // For the SVG ring: 2 * PI * r (where r = 45)
  const RING_CIRCUMFERENCE = 2 * Math.PI * 45;
  const dashOffset = RING_CIRCUMFERENCE * (1 - percentage / 100);

  return (
    <section
      aria-labelledby="result-heading"
      className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm"
    >
      <div
        className={cn(
          'border-b px-6 py-5',
          passed
            ? 'border-emerald-200 bg-gradient-to-r from-emerald-50 to-white'
            : 'border-rose-200 bg-gradient-to-r from-rose-50 to-white',
        )}
      >
        <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
              {examName ?? 'Exam'} Result
            </p>
            <h2
              id="result-heading"
              className="mt-1 text-2xl font-bold text-slate-900 sm:text-3xl"
            >
              {passed ? 'You passed!' : 'Not passed'}
            </h2>
            <span
              className={cn(
                'mt-2 inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-sm font-semibold',
                passed
                  ? 'bg-emerald-100 text-emerald-800'
                  : 'bg-rose-100 text-rose-800',
              )}
            >
              {passed ? (
                <Trophy className="h-4 w-4" aria-hidden="true" />
              ) : (
                <XCircle className="h-4 w-4" aria-hidden="true" />
              )}
              {passed ? 'Pass' : 'Fail'} · {percentage}%
            </span>
          </div>

          {/* Score ring (SVG) */}
          <div className="relative flex h-32 w-32 items-center justify-center">
            <svg
              viewBox="0 0 100 100"
              className="h-32 w-32 -rotate-90"
              aria-hidden="true"
            >
              <circle
                cx="50"
                cy="50"
                r="45"
                fill="none"
                stroke="currentColor"
                strokeWidth="8"
                className="text-slate-100"
              />
              <circle
                cx="50"
                cy="50"
                r="45"
                fill="none"
                stroke="currentColor"
                strokeWidth="8"
                strokeLinecap="round"
                strokeDasharray={RING_CIRCUMFERENCE}
                strokeDashoffset={dashOffset}
                className={passed ? 'text-emerald-500' : 'text-rose-500'}
              />
            </svg>
            <div className="absolute flex flex-col items-center">
              <span className="text-2xl font-bold text-slate-900">
                {percentage}%
              </span>
              <span className="text-xs text-slate-500">score</span>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-px bg-slate-200 sm:grid-cols-4">
        <div className="bg-white p-4">
          <div className="flex items-center gap-1.5 text-xs text-slate-500">
            <Trophy className="h-3.5 w-3.5" aria-hidden="true" />
            Score
          </div>
          <p className="mt-1 text-xl font-bold text-slate-900">
            {score}
            <span className="text-sm font-normal text-slate-500">
              {' '}
              / {totalMarks}
            </span>
          </p>
        </div>
        <div className="bg-white p-4">
          <div className="flex items-center gap-1.5 text-xs text-emerald-600">
            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
            Correct
          </div>
          <p className="mt-1 text-xl font-bold text-emerald-700">
            {correctCount}
          </p>
        </div>
        <div className="bg-white p-4">
          <div className="flex items-center gap-1.5 text-xs text-rose-600">
            <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
            Wrong
          </div>
          <p className="mt-1 text-xl font-bold text-rose-700">{wrongCount}</p>
        </div>
        <div className="bg-white p-4">
          <div className="flex items-center gap-1.5 text-xs text-slate-500">
            <FileQuestion className="h-3.5 w-3.5" aria-hidden="true" />
            Unanswered
          </div>
          <p className="mt-1 text-xl font-bold text-slate-700">
            {unansweredCount}
          </p>
        </div>
      </div>

      <div className="flex flex-col items-start gap-3 border-t border-slate-100 px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2 text-sm text-slate-600">
          <Clock className="h-4 w-4" aria-hidden="true" />
          <span>
            Time taken:{' '}
            <span className="font-semibold text-slate-800">
              {formatSeconds(timeTaken)}
            </span>
          </span>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            href={`/exams/${examId}/take`}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            Retake Exam
          </Link>
          <Link
            href="/exams"
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-md bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700"
          >
            Back to Exams
          </Link>
        </div>
      </div>
    </section>
  );
}
