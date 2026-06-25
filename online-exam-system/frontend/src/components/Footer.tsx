import Link from 'next/link';
import { Github, Linkedin, Mail, Trophy, Twitter } from 'lucide-react';

export default function Footer() {
  const year = new Date().getFullYear();
  return (
    <footer className="mt-auto border-t border-slate-200 bg-slate-50">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-3">
          <div>
            <div className="flex items-center gap-2 text-lg font-bold text-brand-700">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-brand-600 text-white">
                <Trophy className="h-4 w-4" aria-hidden="true" />
              </span>
              QuizMaster
            </div>
            <p className="mt-3 text-sm text-slate-600">
              Practice MCQs with timed exams, instant scoring, and detailed
              per-question review. Built for self-learners and students.
            </p>
          </div>

          <div>
            <h3 className="text-sm font-semibold uppercase tracking-wide text-slate-700">
              Quick Links
            </h3>
            <ul className="mt-3 space-y-2 text-sm text-slate-600">
              <li>
                <Link href="/" className="hover:text-brand-700">
                  Home
                </Link>
              </li>
              <li>
                <Link href="/exams" className="hover:text-brand-700">
                  Browse Exams
                </Link>
              </li>
              <li>
                <Link href="/history" className="hover:text-brand-700">
                  My History
                </Link>
              </li>
              <li>
                <Link href="/login" className="hover:text-brand-700">
                  Login
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold uppercase tracking-wide text-slate-700">
              Connect
            </h3>
            <ul className="mt-3 space-y-2 text-sm text-slate-600">
              <li className="flex items-center gap-2">
                <Mail className="h-4 w-4 text-slate-500" aria-hidden="true" />
                <a
                  href="mailto:hello@quizmaster.example"
                  className="hover:text-brand-700"
                >
                  hello@quizmaster.example
                </a>
              </li>
              <li className="flex items-center gap-3 pt-1">
                <a
                  href="#"
                  aria-label="GitHub"
                  className="text-slate-500 hover:text-brand-700"
                >
                  <Github className="h-5 w-5" aria-hidden="true" />
                </a>
                <a
                  href="#"
                  aria-label="Twitter"
                  className="text-slate-500 hover:text-brand-700"
                >
                  <Twitter className="h-5 w-5" aria-hidden="true" />
                </a>
                <a
                  href="#"
                  aria-label="LinkedIn"
                  className="text-slate-500 hover:text-brand-700"
                >
                  <Linkedin className="h-5 w-5" aria-hidden="true" />
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-8 border-t border-slate-200 pt-6 text-center text-xs text-slate-500">
          &copy; {year} QuizMaster. All rights reserved. Built with Next.js &amp;
          Tailwind CSS.
        </div>
      </div>
    </footer>
  );
}
