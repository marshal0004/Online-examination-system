'use client';

import { Flag } from 'lucide-react';
import type { QuestionForAttempt } from '@/lib/types';
import { cn } from '@/lib/utils';

interface QuestionViewProps {
  question: QuestionForAttempt;
  questionNumber: number;
  totalQuestions: number;
  selectedOption: number | null;
  isFlagged: boolean;
  onSelectOption: (optionIndex: number) => void;
  onToggleFlag: () => void;
}

/**
 * Renders one question at a time with its four options as radio inputs.
 *
 * Accessibility:
 *  - The question text is wrapped in a `<fieldset>` with a `<legend>` (so the
 *    radio group is announced correctly by screen readers).
 *  - Each option is a real `<input type="radio">` wrapped in a `<label>` so
 *    keyboard users can Tab into the group and use arrow keys to navigate.
 *  - The "flag" toggle is a real button with `aria-pressed`.
 */
export default function QuestionView({
  question,
  questionNumber,
  totalQuestions,
  selectedOption,
  isFlagged,
  onSelectOption,
  onToggleFlag,
}: QuestionViewProps) {
  const groupName = `question-${question.id}`;

  return (
    <section
      aria-labelledby={`question-text-${question.id}`}
      className="animate-fade-in"
    >
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm font-medium text-slate-500">
          Question{' '}
          <span className="font-bold text-brand-700">{questionNumber}</span> of{' '}
          {totalQuestions}
          <span className="ml-2 rounded-full bg-slate-100 px-2 py-0.5 text-xs text-slate-600">
            {question.marks} {question.marks === 1 ? 'mark' : 'marks'}
          </span>
        </p>
        <button
          type="button"
          onClick={onToggleFlag}
          aria-pressed={isFlagged}
          className={cn(
            'inline-flex min-h-[40px] items-center gap-1.5 rounded-md border px-3 py-1.5 text-sm font-medium transition-colors',
            isFlagged
              ? 'border-amber-300 bg-amber-50 text-amber-800'
              : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50',
          )}
        >
          <Flag
            className={cn('h-4 w-4', isFlagged && 'fill-amber-500 text-amber-600')}
            aria-hidden="true"
          />
          {isFlagged ? 'Flagged for review' : 'Flag for review'}
        </button>
      </div>

      <fieldset className="mb-6">
        <legend className="block">
          <h3
            id={`question-text-${question.id}`}
            className="text-lg font-semibold leading-snug text-slate-900 sm:text-xl"
          >
            {question.text}
          </h3>
        </legend>

        <div
          role="radiogroup"
          aria-label={`Answer options for question ${questionNumber}`}
          className="mt-4 grid gap-3"
        >
          {question.options.map((option, idx) => {
            const isSelected = selectedOption === idx;
            const letter = String.fromCharCode(65 + idx);
            return (
              <label
                key={idx}
                className={cn(
                  'flex min-h-[52px] cursor-pointer items-center gap-3 rounded-lg border-2 px-4 py-3 text-left transition-all',
                  isSelected
                    ? 'border-brand-500 bg-brand-50 shadow-sm'
                    : 'border-slate-200 bg-white hover:border-brand-300 hover:bg-slate-50',
                )}
              >
                <input
                  type="radio"
                  name={groupName}
                  value={idx}
                  checked={isSelected}
                  onChange={() => onSelectOption(idx)}
                  className="h-4 w-4 cursor-pointer accent-brand-600"
                  aria-label={`Option ${letter}: ${option}`}
                />
                <span
                  className={cn(
                    'flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-full text-sm font-bold',
                    isSelected
                      ? 'bg-brand-600 text-white'
                      : 'bg-slate-100 text-slate-600',
                  )}
                  aria-hidden="true"
                >
                  {letter}
                </span>
                <span className="text-sm text-slate-800 sm:text-base">
                  {option}
                </span>
              </label>
            );
          })}
        </div>
      </fieldset>
    </section>
  );
}
