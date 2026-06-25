'use client';

import { cn } from '@/lib/utils';

interface QuestionPaletteProps {
  total: number;
  currentIndex: number;
  answers: Record<string, number>;
  flagged: Set<string>;
  questionIds: string[];
  onJump: (index: number) => void;
  /** When rendered inside the mobile drawer, render the close button. */
  onClose?: () => void;
}

/**
 * Grid of numbered question buttons. Each cell is color-coded by state:
 *  - current:       blue ring + bold
 *  - answered:      green
 *  - flagged:       amber
 *  - unvisited:     slate (default)
 *
 * Clicking a cell jumps to that question. Keyboard accessible (Tab + Enter).
 */
export default function QuestionPalette({
  total,
  currentIndex,
  answers,
  flagged,
  questionIds,
  onJump,
  onClose,
}: QuestionPaletteProps) {
  return (
    <aside
      aria-label="Question palette"
      className="flex h-full flex-col rounded-lg border border-slate-200 bg-white p-4"
    >
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-sm font-semibold text-slate-800">Questions</h2>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close palette"
            className="rounded-md p-1 text-slate-500 hover:bg-slate-100 lg:hidden"
          >
            ✕
          </button>
        )}
      </div>

      {/* Legend */}
      <ul className="mb-4 grid grid-cols-2 gap-x-2 gap-y-1 text-[11px] text-slate-600">
        <li className="flex items-center gap-1.5">
          <span className="h-3 w-3 rounded bg-brand-500" aria-hidden="true" />
          Current
        </li>
        <li className="flex items-center gap-1.5">
          <span className="h-3 w-3 rounded bg-emerald-500" aria-hidden="true" />
          Answered
        </li>
        <li className="flex items-center gap-1.5">
          <span className="h-3 w-3 rounded bg-amber-500" aria-hidden="true" />
          Flagged
        </li>
        <li className="flex items-center gap-1.5">
          <span className="h-3 w-3 rounded bg-slate-200" aria-hidden="true" />
          Unvisited
        </li>
      </ul>

      <div className="thin-scroll -mr-1 max-h-96 overflow-y-auto pr-1 lg:max-h-[60vh]">
        <div className="grid grid-cols-5 gap-2">
          {Array.from({ length: total }, (_, i) => {
            const qid = questionIds[i];
            const isCurrent = i === currentIndex;
            const isAnswered = qid !== undefined && qid in answers;
            const isFlagged = qid !== undefined && flagged.has(qid);

            const stateLabel = [
              isCurrent ? 'current' : '',
              isAnswered ? 'answered' : 'not answered',
              isFlagged ? 'flagged for review' : '',
            ]
              .filter(Boolean)
              .join(', ');

            return (
              <button
                key={i}
                type="button"
                onClick={() => onJump(i)}
                aria-label={`Question ${i + 1}, ${stateLabel}`}
                aria-current={isCurrent ? 'true' : undefined}
                className={cn(
                  'flex min-h-[44px] min-w-[44px] items-center justify-center rounded-md border text-sm font-semibold transition-all',
                  isCurrent
                    ? 'border-brand-600 bg-brand-500 text-white ring-2 ring-brand-300'
                    : isAnswered
                      ? isFlagged
                        ? 'border-amber-400 bg-amber-100 text-amber-900'
                        : 'border-emerald-300 bg-emerald-100 text-emerald-800'
                      : isFlagged
                        ? 'border-amber-300 bg-amber-50 text-amber-800'
                        : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50',
                )}
              >
                {i + 1}
              </button>
            );
          })}
        </div>
      </div>

      <div className="mt-4 border-t border-slate-100 pt-3 text-xs text-slate-600">
        <p>
          Answered:{' '}
          <span className="font-semibold text-emerald-700">
            {Object.keys(answers).length}
          </span>{' '}
          / {total}
        </p>
        <p className="mt-1">
          Flagged:{' '}
          <span className="font-semibold text-amber-700">{flagged.size}</span>
        </p>
      </div>
    </aside>
  );
}
