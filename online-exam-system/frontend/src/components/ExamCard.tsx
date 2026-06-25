import Link from 'next/link';
import { Clock, FileText, Trophy } from 'lucide-react';
import type { ExamSummary } from '@/lib/types';
import { cn, difficultyColor, formatDuration } from '@/lib/utils';

interface ExamCardProps {
  exam: ExamSummary;
  href?: string;
  ctaLabel?: string;
}

export default function ExamCard({
  exam,
  href,
  ctaLabel = 'Start',
}: ExamCardProps) {
  const targetHref = href ?? `/exams/${exam.id}`;
  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm transition-shadow hover:shadow-md">
      <div className="flex items-start justify-between gap-2 border-b border-slate-100 bg-gradient-to-br from-brand-50 to-white p-5">
        <div>
          <span className="inline-flex items-center rounded-full border border-brand-200 bg-white px-2.5 py-0.5 text-xs font-medium text-brand-700">
            {exam.category}
          </span>
          <h3 className="mt-2 text-lg font-bold text-slate-900 group-hover:text-brand-700">
            {exam.name}
          </h3>
        </div>
        <span
          className={cn(
            'rounded-full border px-2.5 py-0.5 text-xs font-semibold capitalize',
            difficultyColor(exam.difficulty),
          )}
        >
          {exam.difficulty}
        </span>
      </div>

      <div className="flex flex-1 flex-col p-5">
        <p className="line-clamp-2 min-h-[2.5rem] text-sm text-slate-600">
          {exam.description}
        </p>

        <dl className="mt-4 grid grid-cols-3 gap-2 text-center text-xs">
          <div className="rounded-md bg-slate-50 p-2">
            <dt className="text-slate-500">
              <Clock className="mx-auto mb-0.5 h-3.5 w-3.5" aria-hidden="true" />
              Time
            </dt>
            <dd className="text-sm font-semibold text-slate-900">
              {formatDuration(exam.duration_minutes)}
            </dd>
          </div>
          <div className="rounded-md bg-slate-50 p-2">
            <dt className="text-slate-500">
              <FileText
                className="mx-auto mb-0.5 h-3.5 w-3.5"
                aria-hidden="true"
              />
              Questions
            </dt>
            <dd className="text-sm font-semibold text-slate-900">
              {exam.question_count}
            </dd>
          </div>
          <div className="rounded-md bg-slate-50 p-2">
            <dt className="text-slate-500">
              <Trophy className="mx-auto mb-0.5 h-3.5 w-3.5" aria-hidden="true" />
              Marks
            </dt>
            <dd className="text-sm font-semibold text-slate-900">
              {exam.total_marks}
            </dd>
          </div>
        </dl>

        <div className="mt-5 flex items-center justify-between gap-2">
          <span className="text-xs text-slate-500">
            Pass: {Math.round(exam.passing_percentage)}%
          </span>
          <Link
            href={targetHref}
            className="inline-flex min-h-[40px] items-center rounded-md bg-brand-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-brand-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-2"
          >
            {ctaLabel}
          </Link>
        </div>
      </div>
    </article>
  );
}
