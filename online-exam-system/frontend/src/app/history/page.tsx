'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowRight,
  Calendar,
  CheckCircle2,
  Clock,
  FileText,
  Loader2,
  LogIn,
  Trophy,
  XCircle,
} from 'lucide-react';
import { listAttempts } from '@/lib/api';
import { useAuth } from '@/hooks/useAuth';
import type { AttemptOut } from '@/lib/types';
import { cn, formatDateTime, formatSeconds } from '@/lib/utils';

export default function HistoryPage() {
  const router = useRouter();
  const { isReady, isAuthenticated } = useAuth();
  const [attempts, setAttempts] = useState<AttemptOut[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isReady) return;
    if (!isAuthenticated) {
      router.replace(`/login?redirect=${encodeURIComponent('/history')}`);
      return;
    }
    let mounted = true;
    (async () => {
      try {
        const data = await listAttempts();
        if (!mounted) return;
        setAttempts(data);
      } catch (err) {
        if (mounted) {
          setError(
            err instanceof Error
              ? err.message
              : 'Failed to load your attempt history.',
          );
        }
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, [isReady, isAuthenticated, router]);

  if (!isReady || loading) {
    return (
      <div className="mx-auto flex max-w-4xl flex-col items-center justify-center px-4 py-20 sm:px-6">
        <Loader2 className="h-10 w-10 animate-spin text-brand-600" aria-hidden="true" />
        <p className="mt-3 text-sm text-slate-600">
          Loading your attempt history…
        </p>
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="mx-auto max-w-md px-4 py-12 sm:px-6">
        <div className="rounded-lg border border-amber-200 bg-amber-50 p-6 text-center">
          <LogIn className="mx-auto h-10 w-10 text-amber-600" aria-hidden="true" />
          <h1 className="mt-3 text-lg font-bold text-amber-800">
            Login required
          </h1>
          <p className="mt-2 text-sm text-amber-700">
            Redirecting you to login…
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
      <header className="mb-6">
        <h1 className="text-3xl font-bold text-slate-900 sm:text-4xl">
          My Attempt History
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          A record of every exam you&apos;ve submitted. Click any attempt to
          review the answers in detail.
        </p>
      </header>

      {error ? (
        <div className="rounded-lg border border-rose-200 bg-rose-50 p-6 text-center">
          <p className="text-sm font-medium text-rose-700">{error}</p>
        </div>
      ) : attempts.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-10 text-center">
          <Trophy className="mx-auto h-12 w-12 text-slate-400" aria-hidden="true" />
          <h2 className="mt-3 text-lg font-semibold text-slate-700">
            No attempts yet
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Take your first exam to start building your history.
          </p>
          <Link
            href="/exams"
            className="mt-5 inline-flex min-h-[44px] items-center gap-1.5 rounded-md bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700"
          >
            Browse Exams
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      ) : (
        <>
          <p className="mb-4 text-sm text-slate-500">
            Showing{' '}
            <span className="font-semibold text-slate-700">
              {attempts.length}
            </span>{' '}
            {attempts.length === 1 ? 'attempt' : 'attempts'} (most recent first)
          </p>
          <ul className="space-y-3">
            {attempts.map((a) => {
              const passed = a.passed === true;
              const percentage =
                a.percentage != null ? Math.round(a.percentage) : 0;
              return (
                <li key={a.id}>
                  <Link
                    href={`/exams/${a.exam_id}/result?attempt_id=${a.id}`}
                    className="block rounded-lg border border-slate-200 bg-white p-4 shadow-sm transition-all hover:border-brand-300 hover:shadow-md"
                  >
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <span
                            className={cn(
                              'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold',
                              passed
                                ? 'bg-emerald-100 text-emerald-800'
                                : 'bg-rose-100 text-rose-800',
                            )}
                          >
                            {passed ? (
                              <CheckCircle2
                                className="h-3 w-3"
                                aria-hidden="true"
                              />
                            ) : (
                              <XCircle className="h-3 w-3" aria-hidden="true" />
                            )}
                            {passed ? 'Pass' : 'Fail'}
                          </span>
                          <h2 className="truncate text-base font-semibold text-slate-900">
                            {a.exam_name ?? a.exam_id}
                          </h2>
                        </div>
                        <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
                          <span className="inline-flex items-center gap-1">
                            <Calendar
                              className="h-3.5 w-3.5"
                              aria-hidden="true"
                            />
                            {a.submitted_at
                              ? formatDateTime(a.submitted_at)
                              : '—'}
                          </span>
                          {a.time_taken_seconds != null && (
                            <span className="inline-flex items-center gap-1">
                              <Clock
                                className="h-3.5 w-3.5"
                                aria-hidden="true"
                              />
                              {formatSeconds(a.time_taken_seconds)}
                            </span>
                          )}
                          <span className="inline-flex items-center gap-1">
                            <FileText
                              className="h-3.5 w-3.5"
                              aria-hidden="true"
                            />
                            Score:{' '}
                            <strong className="text-slate-700">
                              {a.score ?? 0}/{a.total_marks}
                            </strong>
                          </span>
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        <div className="text-right">
                          <p
                            className={cn(
                              'text-2xl font-bold',
                              passed ? 'text-emerald-600' : 'text-rose-600',
                            )}
                          >
                            {percentage}%
                          </p>
                          <p className="text-[10px] uppercase tracking-wide text-slate-400">
                            score
                          </p>
                        </div>
                        <ArrowRight
                          className="h-5 w-5 text-slate-400"
                          aria-hidden="true"
                        />
                      </div>
                    </div>
                  </Link>
                </li>
              );
            })}
          </ul>
        </>
      )}
    </div>
  );
}
