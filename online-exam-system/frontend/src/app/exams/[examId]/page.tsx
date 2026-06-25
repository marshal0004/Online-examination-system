'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  Clock,
  FileText,
  ListChecks,
  LogIn,
  PlayCircle,
  Target,
  Trophy,
} from 'lucide-react';
import { fetchExamById } from '@/lib/api';
import { useAuth } from '@/hooks/useAuth';
import type { ExamDetail } from '@/lib/types';
import { cn, difficultyColor, formatDuration } from '@/lib/utils';

interface PageProps {
  params: { examId: string };
}

export default function ExamIntroPage({ params }: PageProps) {
  const router = useRouter();
  const { isReady, isAuthenticated } = useAuth();
  const [exam, setExam] = useState<ExamDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const data = await fetchExamById(params.examId);
        if (!mounted) return;
        setExam(data);
      } catch (err) {
        if (mounted) {
          setError(
            err instanceof Error ? err.message : 'Failed to load exam',
          );
        }
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, [params.examId]);

  const handleBegin = () => {
    if (!isAuthenticated) {
      router.push(
        `/login?redirect=${encodeURIComponent(`/exams/${params.examId}/take`)}`,
      );
      return;
    }
    router.push(`/exams/${params.examId}/take`);
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="h-8 w-48 animate-pulse rounded bg-slate-200" />
        <div className="mt-6 h-64 animate-pulse rounded-xl bg-slate-100" />
      </div>
    );
  }

  if (error || !exam) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-8 text-center">
          <h1 className="text-xl font-bold text-rose-800">Exam not found</h1>
          <p className="mt-2 text-sm text-rose-700">
            {error ?? 'The exam you are looking for does not exist.'}
          </p>
          <Link
            href="/exams"
            className="mt-4 inline-flex items-center gap-1.5 rounded-md bg-rose-600 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-700"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to Exams
          </Link>
        </div>
      </div>
    );
  }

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

      <article className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <header className="border-b border-slate-100 bg-gradient-to-br from-brand-50 to-white p-6 sm:p-8">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center rounded-full border border-brand-200 bg-white px-2.5 py-0.5 text-xs font-medium text-brand-700">
              {exam.category}
            </span>
            <span
              className={cn(
                'rounded-full border px-2.5 py-0.5 text-xs font-semibold capitalize',
                difficultyColor(exam.difficulty),
              )}
            >
              {exam.difficulty}
            </span>
          </div>
          <h1 className="mt-3 text-3xl font-bold text-slate-900 sm:text-4xl">
            {exam.name}
          </h1>
          <p className="mt-3 max-w-2xl text-sm text-slate-600 sm:text-base">
            {exam.description}
          </p>
        </header>

        <div className="p-6 sm:p-8">
          <h2 className="text-lg font-semibold text-slate-900">
            Exam details
          </h2>
          <dl className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <DetailItem
              icon={Clock}
              label="Duration"
              value={formatDuration(exam.duration_minutes)}
            />
            <DetailItem
              icon={FileText}
              label="Questions"
              value={`${exam.question_count} MCQs`}
            />
            <DetailItem
              icon={Trophy}
              label="Total marks"
              value={`${exam.total_marks}`}
            />
            <DetailItem
              icon={Target}
              label="Passing percentage"
              value={`${Math.round(exam.passing_percentage)}%`}
            />
            <DetailItem
              icon={BookOpen}
              label="Category"
              value={exam.category}
            />
            <DetailItem
              icon={ListChecks}
              label="Difficulty"
              value={
                exam.difficulty.charAt(0).toUpperCase() + exam.difficulty.slice(1)
              }
            />
          </dl>

          <div className="mt-6 rounded-lg border border-slate-200 bg-slate-50 p-4">
            <h3 className="text-sm font-semibold text-slate-800">
              Before you begin
            </h3>
            <ul className="mt-2 space-y-1.5 text-sm text-slate-600">
              <li className="flex items-start gap-2">
                <CheckCircle2
                  className="mt-0.5 h-4 w-4 flex-shrink-0 text-emerald-600"
                  aria-hidden="true"
                />
                <span>
                  The timer starts as soon as you begin and auto-submits when it
                  reaches zero.
                </span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2
                  className="mt-0.5 h-4 w-4 flex-shrink-0 text-emerald-600"
                  aria-hidden="true"
                />
                <span>
                  You can navigate between questions and flag tricky ones for
                  review.
                </span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2
                  className="mt-0.5 h-4 w-4 flex-shrink-0 text-emerald-600"
                  aria-hidden="true"
                />
                <span>
                  Your progress is saved on the server — if you refresh, you can
                  resume where you left off.
                </span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2
                  className="mt-0.5 h-4 w-4 flex-shrink-0 text-emerald-600"
                  aria-hidden="true"
                />
                <span>
                  Correct answers and explanations are revealed only after
                  submission.
                </span>
              </li>
            </ul>
          </div>

          {isReady && !isAuthenticated && (
            <div
              role="alert"
              className="mt-6 flex items-start gap-3 rounded-md border border-amber-200 bg-amber-50 p-4"
            >
              <LogIn
                className="mt-0.5 h-5 w-5 flex-shrink-0 text-amber-600"
                aria-hidden="true"
              />
              <div className="flex-1">
                <p className="text-sm font-medium text-amber-800">
                  Please log in to start this exam
                </p>
                <p className="mt-0.5 text-xs text-amber-700">
                  We need your account to track your attempts and save your
                  score.
                </p>
              </div>
              <Link
                href={`/login?redirect=${encodeURIComponent(`/exams/${params.examId}/take`)}`}
                className="inline-flex min-h-[40px] items-center rounded-md bg-amber-600 px-3 py-1.5 text-sm font-semibold text-white hover:bg-amber-700"
              >
                Login
              </Link>
            </div>
          )}

          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <button
              type="button"
              onClick={handleBegin}
              disabled={!isReady}
              className="inline-flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-md bg-brand-600 px-6 py-3 text-base font-semibold text-white shadow-sm hover:bg-brand-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <PlayCircle className="h-5 w-5" aria-hidden="true" />
              Begin Exam
            </button>
            <Link
              href="/exams"
              className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-md border border-slate-300 bg-white px-6 py-3 text-base font-semibold text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </Link>
          </div>
        </div>
      </article>
    </div>
  );
}

function DetailItem({
  icon: Icon,
  label,
  value,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: string;
}) {
  return (
    <div className="flex items-center gap-3 rounded-lg border border-slate-200 bg-white p-3">
      <span className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-md bg-brand-50 text-brand-600">
        <Icon className="h-4 w-4" aria-hidden="true" />
      </span>
      <div>
        <dt className="text-xs text-slate-500">{label}</dt>
        <dd className="text-sm font-semibold text-slate-900">{value}</dd>
      </div>
    </div>
  );
}
