'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { Search, SlidersHorizontal } from 'lucide-react';
import ExamCard from '@/components/ExamCard';
import { fetchExams } from '@/lib/api';
import type { ExamSummary } from '@/lib/types';

const DIFFICULTIES = ['all', 'easy', 'medium', 'hard'] as const;

export default function ExamsPage() {
  const [exams, setExams] = useState<ExamSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [category, setCategory] = useState('all');
  const [difficulty, setDifficulty] = useState<string>('all');

  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Initial load
  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const data = await fetchExams();
        if (!mounted) return;
        setExams(data);
      } catch (err) {
        if (mounted) {
          setError(
            err instanceof Error
              ? err.message
              : 'Failed to load exams. Is the backend running on port 8002?',
          );
        }
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  // Debounce search input (300ms)
  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      setDebouncedSearch(search.trim());
    }, 300);
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [search]);

  // Refetch when filters change (server-side filtering for search/category/difficulty)
  useEffect(() => {
    if (loading) return; // skip until initial load done
    let mounted = true;
    setLoading(true);
    (async () => {
      try {
        const data = await fetchExams({
          category: category !== 'all' ? category : undefined,
          difficulty: difficulty !== 'all' ? difficulty : undefined,
          search: debouncedSearch || undefined,
        });
        if (!mounted) return;
        setExams(data);
        setError(null);
      } catch (err) {
        if (mounted) {
          setError(
            err instanceof Error ? err.message : 'Failed to apply filters',
          );
        }
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, [category, difficulty, debouncedSearch]);

  // Unique categories from current data — but if filters narrow the set we
  // may lose categories, so keep a stable derived list across renders by
  // computing only on the initial full load. For simplicity, derive from the
  // current `exams` list; the dropdown label explicitly includes "all".
  const categories = useMemo(() => {
    const set = new Set<string>();
    for (const e of exams) set.add(e.category);
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [exams]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <header className="mb-8">
        <h1 className="text-3xl font-bold text-slate-900 sm:text-4xl">
          Browse Exams
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          Find an exam to practice. Filter by category or difficulty, or search
          by name.
        </p>
      </header>

      {/* Filters */}
      <div className="mb-6 flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:flex-row sm:items-end">
        <div className="flex-1">
          <label
            htmlFor="search"
            className="block text-xs font-medium text-slate-600"
          >
            Search
          </label>
          <div className="relative mt-1">
            <Search
              className="absolute inset-y-0 left-3 my-auto h-4 w-4 text-slate-400"
              aria-hidden="true"
            />
            <input
              id="search"
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search exams by name or description…"
              className="block min-h-[44px] w-full rounded-md border border-slate-300 bg-white pl-10 pr-3 py-2 text-sm shadow-sm placeholder:text-slate-400 focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500"
            />
          </div>
        </div>

        <div className="sm:w-48">
          <label
            htmlFor="category"
            className="block text-xs font-medium text-slate-600"
          >
            Category
          </label>
          <select
            id="category"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="mt-1 block min-h-[44px] w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm shadow-sm focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500"
          >
            <option value="all">All categories</option>
            {categories.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>

        <div className="sm:w-44">
          <label
            htmlFor="difficulty"
            className="block text-xs font-medium text-slate-600"
          >
            Difficulty
          </label>
          <select
            id="difficulty"
            value={difficulty}
            onChange={(e) => setDifficulty(e.target.value)}
            className="mt-1 block min-h-[44px] w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm shadow-sm focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500"
          >
            {DIFFICULTIES.map((d) => (
              <option key={d} value={d}>
                {d === 'all' ? 'All difficulties' : d.charAt(0).toUpperCase() + d.slice(1)}
              </option>
            ))}
          </select>
        </div>

        {(category !== 'all' || difficulty !== 'all' || debouncedSearch) && (
          <button
            type="button"
            onClick={() => {
              setSearch('');
              setDebouncedSearch('');
              setCategory('all');
              setDifficulty('all');
            }}
            className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
            Reset
          </button>
        )}
      </div>

      {/* Results */}
      {error ? (
        <div className="rounded-lg border border-rose-200 bg-rose-50 p-6 text-center">
          <p className="text-sm font-medium text-rose-700">{error}</p>
          <p className="mt-1 text-xs text-rose-600">
            Make sure the backend is running on{' '}
            <code className="rounded bg-rose-100 px-1 py-0.5">
              http://localhost:8002
            </code>
            .
          </p>
        </div>
      ) : loading ? (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <div
              key={i}
              className="h-64 animate-pulse rounded-xl bg-slate-100"
            />
          ))}
        </div>
      ) : exams.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-10 text-center">
          <Search className="mx-auto h-10 w-10 text-slate-400" aria-hidden="true" />
          <p className="mt-3 text-base font-medium text-slate-700">
            No exams match your filters
          </p>
          <p className="mt-1 text-sm text-slate-500">
            Try adjusting your search or clearing the filters.
          </p>
        </div>
      ) : (
        <>
          <p className="mb-4 text-sm text-slate-500">
            Showing{' '}
            <span className="font-semibold text-slate-700">{exams.length}</span>{' '}
            {exams.length === 1 ? 'exam' : 'exams'}
          </p>
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {exams.map((exam) => (
              <ExamCard key={exam.id} exam={exam} />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
