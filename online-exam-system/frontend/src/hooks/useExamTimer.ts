'use client';

import { useEffect, useRef, useState } from 'react';

/**
 * Drift-free countdown timer.
 *
 * Why not `setInterval(() => setSecondsLeft(s => s - 1), 1000)`?
 * Because when a browser tab is backgrounded, the timer is throttled
 * (sometimes to once per minute). The accumulated-decrement pattern drifts
 * significantly. Instead, we store an absolute end timestamp and re-read
 * `Date.now()` on every tick — even after throttling, the displayed time
 * snaps to the correct wall-clock value as soon as the tab regains focus.
 *
 * Implementation:
 *  - `endTimeRef` holds the epoch-ms when the timer expires.
 *  - A `requestAnimationFrame` loop (or 250ms fallback) re-reads `Date.now()`
 *    and updates the displayed seconds.
 *  - When `left <= 0`, `onExpire` fires exactly once.
 *
 * @param durationSeconds Total seconds the timer should run.
 * @param onExpire        Callback fired when the timer reaches zero.
 */
export function useExamTimer(durationSeconds: number, onExpire: () => void) {
  const [remaining, setRemaining] = useState<number>(durationSeconds);

  // Absolute end time, captured once on mount.
  const endTimeRef = useRef<number>(Date.now() + durationSeconds * 1000);
  // Keep the latest onExpire without re-running the effect.
  const onExpireRef = useRef(onExpire);
  onExpireRef.current = onExpire;
  // Track whether we've already fired onExpire to avoid double-firing.
  const firedRef = useRef(false);

  useEffect(() => {
    let rafId: number;
    let timeoutId: ReturnType<typeof setTimeout> | null = null;

    const tick = () => {
      const now = Date.now();
      const left = Math.max(0, endTimeRef.current - now);
      setRemaining(Math.ceil(left / 1000));

      if (left <= 0) {
        if (!firedRef.current) {
          firedRef.current = true;
          // Defer to next tick so we don't call setState-on-unmounted warnings.
          try {
            onExpireRef.current();
          } catch (err) {
            console.error('onExpire threw', err);
          }
        }
        return;
      }
      // Use a 250ms interval — good balance of UI smoothness vs CPU usage.
      timeoutId = setTimeout(tick, 250);
    };

    // Kick off with rAF for the first frame so the UI updates immediately.
    rafId = requestAnimationFrame(tick);

    // Re-sync immediately on tab visibility change (in case timer was throttled).
    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        const now = Date.now();
        const left = Math.max(0, endTimeRef.current - now);
        setRemaining(Math.ceil(left / 1000));
        if (left <= 0 && !firedRef.current) {
          firedRef.current = true;
          onExpireRef.current();
        }
      }
    };
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      cancelAnimationFrame(rafId);
      if (timeoutId) clearTimeout(timeoutId);
      document.removeEventListener('visibilitychange', onVisibility);
    };
    // Intentionally empty dep array — we want the timer to start once per mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const hh = String(Math.floor(remaining / 3600)).padStart(2, '0');
  const mm = String(Math.floor((remaining % 3600) / 60)).padStart(2, '0');
  const ss = String(remaining % 60).padStart(2, '0');

  return {
    remaining,
    formatted: `${hh}:${mm}:${ss}`,
    isUrgent: remaining <= 60,
  };
}
