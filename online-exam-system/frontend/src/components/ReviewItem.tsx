'use client';

import { Check, Flag, Info, X } from 'lucide-react';
import type { AttemptReviewQuestion } from '@/lib/types';
import { cn } from '@/lib/utils';

interface ReviewItemProps {
  question: AttemptReviewQuestion;
  questionNumber: number;
}

/**
 * Per-question review card. Shows:
 *  - Question text
 *  - All 4 options
 *  - User's answer highlighted (green if correct, red if wrong)
 *  - Correct answer highlighted with green border + ✓ icon
 *  - Explanation text (if provided)
 *
 * Color coding is paired with icons (✓/✗) so colorblind users can
 * interpret the result without relying on color alone.
 */
export default function ReviewItem({
  question,
  questionNumber,
}: ReviewItemProps) {
  const selected = question.selected_option_index;
  const correct = question.correct_option_index;
  const isUnanswered = selected === null || selected === undefined;
  const isCorrect = question.is_correct;

  return (
    <article
      className={cn(
        'overflow-hidden rounded-lg border bg-white shadow-sm',
        isCorrect
          ? 'border-emerald-200'
          : isUnanswered
            ? 'border-slate-200'
            : 'border-rose-200',
      )}
    >
      <header
        className={cn(
          'flex items-start justify-between gap-3 px-5 py-3',
          isCorrect
            ? 'bg-emerald-50'
            : isUnanswered
              ? 'bg-slate-50'
              : 'bg-rose-50',
        )}
      >
        <div className="flex items-start gap-3">
          <span
            className={cn(
              'flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-full text-sm font-bold text-white',
              isCorrect
                ? 'bg-emerald-500'
                : isUnanswered
                  ? 'bg-slate-400'
                  : 'bg-rose-500',
            )}
            aria-hidden="true"
          >
            {isCorrect ? (
              <Check className="h-4 w-4" />
            ) : isUnanswered ? (
              '–'
            ) : (
              <X className="h-4 w-4" />
            )}
          </span>
          <div>
            <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
              Question {questionNumber} · {question.marks}{' '}
              {question.marks === 1 ? 'mark' : 'marks'}
            </p>
            <h3 className="mt-1 text-base font-semibold text-slate-900">
              {question.text}
            </h3>
          </div>
        </div>
        <span
          className={cn(
            'flex-shrink-0 rounded-full px-2.5 py-0.5 text-xs font-semibold',
            isCorrect
              ? 'bg-emerald-100 text-emerald-800'
              : isUnanswered
                ? 'bg-slate-200 text-slate-700'
                : 'bg-rose-100 text-rose-800',
          )}
        >
          {isCorrect ? 'Correct' : isUnanswered ? 'Skipped' : 'Wrong'}
        </span>
      </header>

      <ul className="divide-y divide-slate-100">
        {question.options.map((option, idx) => {
          const isUserAnswer = selected === idx;
          const isCorrectAnswer = correct === idx;

          // Visual priority: correct answer (green) > user's wrong answer (red)
          let cls =
            'border-l-4 border-transparent bg-white px-5 py-3 flex items-start gap-3';
          let badge = null;
          if (isCorrectAnswer) {
            cls =
              'border-l-4 border-emerald-500 bg-emerald-50 px-5 py-3 flex items-start gap-3';
            badge = (
              <span className="ml-auto inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                <Check className="h-3.5 w-3.5" aria-hidden="true" />
                Correct answer
              </span>
            );
          }
          if (isUserAnswer && !isCorrectAnswer) {
            cls =
              'border-l-4 border-rose-500 bg-rose-50 px-5 py-3 flex items-start gap-3';
            badge = (
              <span className="ml-auto inline-flex items-center gap-1 text-xs font-semibold text-rose-700">
                <X className="h-3.5 w-3.5" aria-hidden="true" />
                Your answer
              </span>
            );
          }
          if (isUserAnswer && isCorrectAnswer) {
            badge = (
              <span className="ml-auto inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                <Check className="h-3.5 w-3.5" aria-hidden="true" />
                Your answer &amp; correct
              </span>
            );
          }

          const letter = String.fromCharCode(65 + idx);

          return (
            <li key={idx} className={cls}>
              <span
                className={cn(
                  'flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-full text-xs font-bold',
                  isCorrectAnswer
                    ? 'bg-emerald-500 text-white'
                    : isUserAnswer
                      ? 'bg-rose-500 text-white'
                      : 'bg-slate-100 text-slate-600',
                )}
                aria-hidden="true"
              >
                {letter}
              </span>
              <span className="text-sm text-slate-800">{option}</span>
              {badge}
            </li>
          );
        })}
      </ul>

      {question.explanation && (
        <div className="border-t border-slate-100 bg-brand-50/50 px-5 py-3">
          <p className="flex items-start gap-2 text-sm text-slate-700">
            <Info
              className="mt-0.5 h-4 w-4 flex-shrink-0 text-brand-600"
              aria-hidden="true"
            />
            <span>
              <span className="font-semibold text-brand-800">Explanation: </span>
              {question.explanation}
            </span>
          </p>
        </div>
      )}

      {isUnanswered && !question.explanation && (
        <div className="border-t border-slate-100 bg-slate-50 px-5 py-3">
          <p className="flex items-center gap-2 text-sm text-slate-600">
            <Flag className="h-4 w-4 text-slate-400" aria-hidden="true" />
            You did not answer this question.
          </p>
        </div>
      )}
    </article>
  );
}
