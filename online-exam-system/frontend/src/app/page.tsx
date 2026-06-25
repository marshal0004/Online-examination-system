'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Award,
  BookOpen,
  Clock,
  FileText,
  ListChecks,
  ShieldCheck,
  Sparkles,
  Target,
  TrendingUp,
  Trophy,
  Users,
} from 'lucide-react';
import ExamCard from '@/components/ExamCard';
import { fetchExams, fetchStats } from '@/lib/api';
import type { ExamSummary, StatsResponse } from '@/lib/types';

export default function HomePage() {
  const [stats, setStats] = useState<StatsResponse | null>(null);
  const [featured, setFeatured] = useState<ExamSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const [s, allExams] = await Promise.all([
          fetchStats(),
          fetchExams(),
        ]);
        if (!mounted) return;
        setStats(s);
        // Pick up to 6 featured exams across categories — variety first, then by id.
        const byCategory = new Map<string, ExamSummary>();
        for (const e of allExams) {
          if (!byCategory.has(e.category)) byCategory.set(e.category, e);
        }
        const featuredList = [
          ...byCategory.values(),
          ...allExams.filter((e) => !byCategory.has(e.category)),
        ].slice(0, 6);
        setFeatured(featuredList);
      } catch (err) {
        if (mounted) {
          setError(
            err instanceof Error ? err.message : 'Failed to load platform data',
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

  return (
    <>
      {/* Hero */}
      <section className="relative overflow-hidden bg-gradient-to-br from-brand-700 via-brand-600 to-brand-800 text-white">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-30"
          style={{
            backgroundImage:
              'radial-gradient(circle at 20% 30%, rgba(255,255,255,0.18) 0, transparent 35%), radial-gradient(circle at 80% 60%, rgba(255,255,255,0.12) 0, transparent 40%)',
          }}
        />
        <div className="relative mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8 lg:py-28">
          <div className="mx-auto max-w-3xl text-center">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-medium backdrop-blur">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              Free online exam practice
            </span>
            <h1 className="mt-4 text-4xl font-extrabold tracking-tight sm:text-5xl lg:text-6xl">
              Master any subject with{' '}
              <span className="text-brand-200">QuizMaster</span>
            </h1>
            <p className="mt-5 text-base text-brand-100 sm:text-lg lg:text-xl">
              Timed MCQ exams, instant server-side scoring, and detailed
              per-question review with explanations. Practice like the real
              thing — anywhere, anytime.
            </p>
            <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Link
                href="/exams"
                className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-md bg-white px-6 py-3 text-base font-semibold text-brand-700 shadow-lg transition-transform hover:scale-105 hover:bg-brand-50 sm:w-auto"
              >
                Browse Exams
                <ArrowRight className="h-5 w-5" aria-hidden="true" />
              </Link>
              <Link
                href="/register"
                className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-md border border-white/30 bg-white/10 px-6 py-3 text-base font-semibold text-white backdrop-blur transition-colors hover:bg-white/20 sm:w-auto"
              >
                Create free account
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Stats strip */}
      <section
        aria-label="Platform statistics"
        className="border-b border-slate-200 bg-white"
      >
        <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
          {loading ? (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              {[0, 1, 2].map((i) => (
                <div
                  key={i}
                  className="h-20 animate-pulse rounded-lg bg-slate-100"
                />
              ))}
            </div>
          ) : (
            <dl className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <StatCard
                icon={BookOpen}
                label="Total Exams"
                value={stats?.total_exams ?? 0}
              />
              <StatCard
                icon={FileText}
                label="Total Questions"
                value={stats?.total_questions ?? 0}
              />
              <StatCard
                icon={TrendingUp}
                label="Attempts Submitted"
                value={stats?.total_attempts ?? 0}
              />
            </dl>
          )}
          {error && !loading && (
            <p className="mt-3 text-center text-sm text-slate-500">
              Could not load live stats — backend may be offline.
            </p>
          )}
        </div>
      </section>

      {/* Intro / Features */}
      <section
        aria-labelledby="features-heading"
        className="bg-slate-50 py-16 sm:py-20"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <h2
              id="features-heading"
              className="text-3xl font-bold text-slate-900 sm:text-4xl"
            >
              Built for serious practice
            </h2>
            <p className="mt-3 text-base text-slate-600">
              Whether you&apos;re a student preparing for placements or a
              professional upskilling in a new language, QuizMaster gives you
              everything you need to test yourself under real exam conditions.
            </p>
          </div>

          <div className="mt-12 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            <FeatureCard
              icon={Clock}
              title="Drift-free timer"
              description="Accurate HH:MM:SS countdown that survives backgrounded tabs — no drift, no surprises. Auto-submits when time runs out."
            />
            <FeatureCard
              icon={ListChecks}
              title="Smart navigation"
              description="Question palette shows your progress at a glance: answered, flagged, current. Jump to any question instantly."
            />
            <FeatureCard
              icon={Target}
              title="Flag for review"
              description="Mark tricky questions and revisit them before submitting. Never lose your place in long exams."
            />
            <FeatureCard
              icon={ShieldCheck}
              title="Server-side scoring"
              description="Scores are computed on the server — no client-side cheating. Correct answers revealed only after submission."
            />
            <FeatureCard
              icon={Award}
              title="Detailed review"
              description="See every question with your answer, the correct one, and a written explanation. Learn from every mistake."
            />
            <FeatureCard
              icon={Users}
              title="Attempt history"
              description="Track your progress over time. Every attempt is saved to your account — accessible from any device."
            />
          </div>
        </div>
      </section>

      {/* Featured exams */}
      <section
        aria-labelledby="featured-heading"
        className="bg-white py-16 sm:py-20"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-end">
            <div>
              <h2
                id="featured-heading"
                className="text-2xl font-bold text-slate-900 sm:text-3xl"
              >
                Featured exams
              </h2>
              <p className="mt-2 text-sm text-slate-600">
                A taste of what&apos;s available — pick one and start practicing.
              </p>
            </div>
            <Link
              href="/exams"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-700 hover:text-brand-800"
            >
              View all exams
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          {loading ? (
            <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {[0, 1, 2, 3, 4, 5].map((i) => (
                <div
                  key={i}
                  className="h-64 animate-pulse rounded-xl bg-slate-100"
                />
              ))}
            </div>
          ) : featured.length === 0 ? (
            <div className="mt-8 rounded-xl border border-dashed border-slate-300 bg-slate-50 p-10 text-center">
              <Trophy
                className="mx-auto h-10 w-10 text-slate-400"
                aria-hidden="true"
              />
              <p className="mt-3 text-sm text-slate-600">
                No exams available yet. Please check back later.
              </p>
            </div>
          ) : (
            <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {featured.map((exam) => (
                <ExamCard key={exam.id} exam={exam} />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* CTA */}
      <section className="bg-brand-700 py-14">
        <div className="mx-auto max-w-4xl px-4 text-center sm:px-6 lg:px-8">
          <h2 className="text-3xl font-bold text-white sm:text-4xl">
            Ready to test your knowledge?
          </h2>
          <p className="mt-3 text-base text-brand-100">
            Browse our catalog of exams and start your first attempt in under a
            minute.
          </p>
          <div className="mt-6 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Link
              href="/exams"
              className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-md bg-white px-6 py-3 text-base font-semibold text-brand-700 shadow-lg hover:bg-brand-50 sm:w-auto"
            >
              Browse Exams
              <ArrowRight className="h-5 w-5" aria-hidden="true" />
            </Link>
            <Link
              href="/register"
              className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-md border border-white/30 bg-transparent px-6 py-3 text-base font-semibold text-white hover:bg-white/10 sm:w-auto"
            >
              Sign up free
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}

function StatCard({
  icon: Icon,
  label,
  value,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: number;
}) {
  return (
    <div className="flex items-center gap-4 rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
      <span className="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-md bg-brand-50 text-brand-600">
        <Icon className="h-6 w-6" aria-hidden="true" />
      </span>
      <div>
        <dd className="text-2xl font-bold text-slate-900">{value}</dd>
        <dt className="text-xs text-slate-500">{label}</dt>
      </div>
    </div>
  );
}

function FeatureCard({
  icon: Icon,
  title,
  description,
}: {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  description: string;
}) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm transition-shadow hover:shadow-md">
      <span className="flex h-11 w-11 items-center justify-center rounded-lg bg-brand-50 text-brand-600">
        <Icon className="h-5 w-5" aria-hidden="true" />
      </span>
      <h3 className="mt-4 text-lg font-semibold text-slate-900">{title}</h3>
      <p className="mt-2 text-sm text-slate-600">{description}</p>
    </div>
  );
}
