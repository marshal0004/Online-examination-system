'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';
import { BookOpen, History, Home, LogOut, Menu, Trophy, X } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { cn } from '@/lib/utils';

const NAV_LINKS = [
  { href: '/', label: 'Home', icon: Home },
  { href: '/exams', label: 'Exams', icon: BookOpen },
  { href: '/history', label: 'History', icon: History, authRequired: true },
] as const;

export default function Navbar() {
  const pathname = usePathname();
  const { user, isAuthenticated, logout, isReady } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);

  const isActive = (href: string): boolean => {
    if (href === '/') return pathname === '/';
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  return (
    <header className="sticky top-0 z-40 w-full border-b border-slate-200/80 bg-white/90 backdrop-blur supports-[backdrop-filter]:bg-white/70">
      <nav
        aria-label="Primary"
        className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8"
      >
        <Link
          href="/"
          className="flex items-center gap-2 text-lg font-bold text-brand-700"
          onClick={() => setMobileOpen(false)}
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-600 text-white">
            <Trophy className="h-5 w-5" aria-hidden="true" />
          </span>
          QuizMaster
        </Link>

        {/* Desktop nav */}
        <ul className="hidden items-center gap-1 md:flex">
          {NAV_LINKS.map((link) => {
            const Icon = link.icon;
            const locked = 'authRequired' in link && link.authRequired && !isAuthenticated;
            return (
              <li key={link.href}>
                <Link
                  href={locked ? '/login' : link.href}
                  aria-current={isActive(link.href) ? 'page' : undefined}
                  className={cn(
                    'inline-flex items-center gap-2 rounded-md px-3 py-2 text-sm font-medium transition-colors',
                    isActive(link.href)
                      ? 'bg-brand-50 text-brand-700'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900',
                    locked && 'cursor-not-allowed opacity-60',
                  )}
                  title={locked ? 'Login required' : undefined}
                >
                  <Icon className="h-4 w-4" aria-hidden="true" />
                  {link.label}
                  {locked && (
                    <span className="ml-1 text-[10px] uppercase tracking-wide text-slate-400">
                      login
                    </span>
                  )}
                </Link>
              </li>
            );
          })}
        </ul>

        {/* Desktop right side */}
        <div className="hidden items-center gap-3 md:flex">
          {isReady && isAuthenticated && user ? (
            <div className="flex items-center gap-3">
              <div className="text-right">
                <p className="text-sm font-medium text-slate-800">
                  {user.name}
                </p>
                <p className="text-xs text-slate-500">{user.email}</p>
              </div>
              <button
                type="button"
                onClick={logout}
                className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50 hover:text-slate-900"
              >
                <LogOut className="h-4 w-4" aria-hidden="true" />
                Logout
              </button>
            </div>
          ) : isReady ? (
            <Link
              href="/login"
              className="inline-flex items-center gap-1.5 rounded-md bg-brand-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-brand-700"
            >
              Login
            </Link>
          ) : null}
        </div>

        {/* Mobile toggle */}
        <button
          type="button"
          aria-label="Open menu"
          aria-expanded={mobileOpen}
          aria-controls="mobile-menu"
          className="inline-flex h-10 w-10 items-center justify-center rounded-md text-slate-700 hover:bg-slate-100 md:hidden"
          onClick={() => setMobileOpen((v) => !v)}
        >
          {mobileOpen ? (
            <X className="h-6 w-6" aria-hidden="true" />
          ) : (
            <Menu className="h-6 w-6" aria-hidden="true" />
          )}
        </button>
      </nav>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div
          id="mobile-menu"
          className="border-t border-slate-200 bg-white px-4 pb-4 pt-2 md:hidden"
        >
          <ul className="space-y-1">
            {NAV_LINKS.map((link) => {
              const Icon = link.icon;
              const locked =
                'authRequired' in link && link.authRequired && !isAuthenticated;
              return (
                <li key={link.href}>
                  <Link
                    href={locked ? '/login' : link.href}
                    aria-current={isActive(link.href) ? 'page' : undefined}
                    onClick={() => setMobileOpen(false)}
                    className={cn(
                      'flex min-h-[44px] items-center gap-3 rounded-md px-3 py-2 text-base font-medium',
                      isActive(link.href)
                        ? 'bg-brand-50 text-brand-700'
                        : 'text-slate-700 hover:bg-slate-100',
                    )}
                  >
                    <Icon className="h-5 w-5" aria-hidden="true" />
                    {link.label}
                    {locked && (
                      <span className="ml-auto text-xs text-slate-400">
                        login required
                      </span>
                    )}
                  </Link>
                </li>
              );
            })}
          </ul>
          <div className="mt-3 border-t border-slate-200 pt-3">
            {isReady && isAuthenticated && user ? (
              <div className="space-y-2">
                <div className="px-3 py-2">
                  <p className="text-sm font-medium text-slate-800">
                    {user.name}
                  </p>
                  <p className="text-xs text-slate-500">{user.email}</p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    logout();
                    setMobileOpen(false);
                  }}
                  className="flex min-h-[44px] w-full items-center gap-2 rounded-md px-3 py-2 text-left text-base font-medium text-slate-700 hover:bg-slate-100"
                >
                  <LogOut className="h-5 w-5" aria-hidden="true" />
                  Logout
                </button>
              </div>
            ) : isReady ? (
              <Link
                href="/login"
                onClick={() => setMobileOpen(false)}
                className="block rounded-md bg-brand-600 px-4 py-3 text-center text-base font-semibold text-white"
              >
                Login
              </Link>
            ) : null}
          </div>
        </div>
      )}
    </header>
  );
}
