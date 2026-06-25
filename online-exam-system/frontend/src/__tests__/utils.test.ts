/**
 * Unit tests for exam frontend — utility functions (pure, no React).
 *
 * These cover the formatting helpers used across the exam UI:
 * duration/seconds/datetime formatting, class name merging, and the
 * difficulty color mapper.
 */
import { describe, it, expect } from 'vitest';
import {
  cn,
  formatDuration,
  formatSeconds,
  formatDateTime,
  difficultyColor,
} from '@/lib/utils';

describe('cn (className merge)', () => {
  it('joins truthy parts with spaces', () => {
    expect(cn('a', 'b', 'c')).toBe('a b c');
  });

  it('drops falsy parts', () => {
    expect(cn('a', false, null, undefined, '', 'b')).toBe('a b');
  });

  it('returns empty string when all parts are falsy', () => {
    expect(cn(false, null, undefined, '')).toBe('');
  });
});

describe('formatDuration', () => {
  it('returns minutes when < 60', () => {
    expect(formatDuration(30)).toBe('30 min');
    expect(formatDuration(1)).toBe('1 min');
  });

  it('returns hours only when minutes divide evenly', () => {
    expect(formatDuration(60)).toBe('1 hr');
    expect(formatDuration(120)).toBe('2 hr');
  });

  it('returns hours and minutes when both present', () => {
    expect(formatDuration(90)).toBe('1 hr 30 min');
    expect(formatDuration(75)).toBe('1 hr 15 min');
  });

  it('handles 0 minutes', () => {
    expect(formatDuration(0)).toBe('0 min');
  });
});

describe('formatSeconds', () => {
  it('formats as HH:MM:SS', () => {
    expect(formatSeconds(0)).toBe('00:00:00');
    expect(formatSeconds(59)).toBe('00:00:59');
    expect(formatSeconds(60)).toBe('00:01:00');
    expect(formatSeconds(3661)).toBe('01:01:01');
  });

  it('handles large values', () => {
    expect(formatSeconds(36000)).toBe('10:00:00');
  });
});

describe('formatDateTime', () => {
  it('returns the input unchanged for invalid date', () => {
    expect(formatDateTime('not-a-date')).toBe('not-a-date');
  });

  it('formats a valid ISO date', () => {
    const result = formatDateTime('2026-06-24T12:00:00Z');
    // Should contain year 2026 and not be the input string
    expect(result).toContain('2026');
    expect(result).not.toBe('2026-06-24T12:00:00Z');
  });
});

describe('difficultyColor', () => {
  it('returns emerald classes for easy', () => {
    expect(difficultyColor('easy')).toContain('emerald');
  });

  it('returns amber classes for medium', () => {
    expect(difficultyColor('medium')).toContain('amber');
  });

  it('returns rose classes for hard', () => {
    expect(difficultyColor('hard')).toContain('rose');
  });

  it('returns gray classes for unknown difficulty', () => {
    expect(difficultyColor('unknown')).toContain('gray');
  });
});
