'use client';

import { useEffect, useRef } from 'react';
import { AlertTriangle } from 'lucide-react';
import { cn } from '@/lib/utils';

interface SubmitDialogProps {
  open: boolean;
  total: number;
  answeredCount: number;
  flaggedCount: number;
  isSubmitting: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

/**
 * Confirmation modal shown when the user clicks "Submit Exam".
 *
 * Traps focus inside the dialog while open and restores focus to the
 * triggering button on close. Uses a real `<dialog>`-style role with
 * appropriate aria attributes (we don't use the native <dialog> element
 * to avoid cross-browser quirks; we implement focus trapping manually).
 */
export default function SubmitDialog({
  open,
  total,
  answeredCount,
  flaggedCount,
  isSubmitting,
  onConfirm,
  onCancel,
}: SubmitDialogProps) {
  const confirmBtnRef = useRef<HTMLButtonElement | null>(null);
  const cancelBtnRef = useRef<HTMLButtonElement | null>(null);
  const previouslyFocusedRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!open) return;
    previouslyFocusedRef.current = document.activeElement as HTMLElement | null;
    // Focus the cancel button by default — safer choice for "Submit" dialogs.
    const t = window.setTimeout(() => {
      cancelBtnRef.current?.focus();
    }, 30);

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        if (!isSubmitting) onCancel();
        return;
      }
      if (e.key === 'Tab') {
        // Simple focus trap: bounce between the two buttons.
        const focusables = [cancelBtnRef.current, confirmBtnRef.current].filter(
          Boolean,
        ) as HTMLElement[];
        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener('keydown', onKey);
    return () => {
      window.clearTimeout(t);
      document.removeEventListener('keydown', onKey);
      previouslyFocusedRef.current?.focus();
    };
  }, [open, isSubmitting, onCancel]);

  if (!open) return null;

  const unanswered = total - answeredCount;
  const hasUnanswered = unanswered > 0;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="submit-dialog-title"
      aria-describedby="submit-dialog-desc"
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
    >
      <button
        type="button"
        aria-label="Cancel submission"
        className="absolute inset-0 bg-slate-900/50 backdrop-blur-sm"
        onClick={() => {
          if (!isSubmitting) onCancel();
        }}
        tabIndex={-1}
      />
      <div
        role="document"
        className="relative z-10 w-full max-w-md animate-fade-in rounded-xl bg-white p-6 shadow-2xl"
      >
        <div className="mb-4 flex items-start gap-3">
          <div
            className={cn(
              'flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full',
              hasUnanswered ? 'bg-amber-100' : 'bg-brand-100',
            )}
          >
            <AlertTriangle
              className={cn(
                'h-5 w-5',
                hasUnanswered ? 'text-amber-600' : 'text-brand-600',
              )}
              aria-hidden="true"
            />
          </div>
          <div>
            <h2
              id="submit-dialog-title"
              className="text-lg font-bold text-slate-900"
            >
              Submit exam?
            </h2>
            <p id="submit-dialog-desc" className="mt-1 text-sm text-slate-600">
              You won&apos;t be able to make changes after submitting.
            </p>
          </div>
        </div>

        <dl className="mb-5 grid grid-cols-3 gap-2 text-center text-sm">
          <div className="rounded-md bg-emerald-50 p-3">
            <dt className="text-xs text-emerald-700">Answered</dt>
            <dd className="text-lg font-bold text-emerald-800">
              {answeredCount}
            </dd>
          </div>
          <div className="rounded-md bg-slate-100 p-3">
            <dt className="text-xs text-slate-600">Unanswered</dt>
            <dd className="text-lg font-bold text-slate-800">{unanswered}</dd>
          </div>
          <div className="rounded-md bg-amber-50 p-3">
            <dt className="text-xs text-amber-700">Flagged</dt>
            <dd className="text-lg font-bold text-amber-800">{flaggedCount}</dd>
          </div>
        </dl>

        {hasUnanswered && (
          <p className="mb-4 rounded-md bg-amber-50 px-3 py-2 text-sm text-amber-800">
            You have {unanswered} unanswered{' '}
            {unanswered === 1 ? 'question' : 'questions'}. Submit anyway?
          </p>
        )}

        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button
            type="button"
            ref={cancelBtnRef}
            onClick={onCancel}
            disabled={isSubmitting}
            className="inline-flex min-h-[44px] items-center justify-center rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
          >
            Cancel
          </button>
          <button
            type="button"
            ref={confirmBtnRef}
            onClick={onConfirm}
            disabled={isSubmitting}
            className="inline-flex min-h-[44px] items-center justify-center rounded-md bg-brand-600 px-5 py-2 text-sm font-semibold text-white shadow-sm hover:bg-brand-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isSubmitting ? (
              <>
                <span className="mr-2 inline-block h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                Submitting…
              </>
            ) : (
              'Submit Exam'
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
