'use client';

import { Clock } from 'lucide-react';
import { useExamTimer } from '@/hooks/useExamTimer';
import { cn } from '@/lib/utils';

interface TimerProps {
  durationSeconds: number;
  onExpire: () => void;
}

/**
 * Renders the exam countdown timer. Uses the drift-free `useExamTimer` hook.
 * Becomes red and pulses when <60s remain; sets `aria-live="polite"` so
 * screen readers announce the last minute.
 */
export default function Timer({ durationSeconds, onExpire }: TimerProps) {
  const { formatted, isUrgent, remaining } = useExamTimer(
    durationSeconds,
    onExpire,
  );

  const shouldAnnounce = isUrgent && remaining > 0 && remaining % 15 === 0;

  return (
    <div
      className={cn(
        'flex items-center gap-2 rounded-md px-3 py-1.5 font-mono text-sm font-semibold tabular-nums',
        isUrgent
          ? 'animate-pulse bg-rose-100 text-rose-700 ring-1 ring-rose-300'
          : 'bg-slate-100 text-slate-800',
      )}
      aria-live={isUrgent ? 'polite' : 'off'}
      aria-atomic="true"
    >
      <Clock className="h-4 w-4" aria-hidden="true" />
      <span aria-label={`Time remaining ${formatted}`}>
        {formatted}
      </span>
      {/* Hidden sr-only announcement for screen readers in the last 15s. */}
      {shouldAnnounce && (
        <span className="sr-only">
          {remaining} seconds remaining.
        </span>
      )}
    </div>
  );
}
