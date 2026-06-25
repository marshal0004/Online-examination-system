import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import { AuthProvider } from '@/components/AuthContext';

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
  display: 'swap',
});

export const metadata: Metadata = {
  title: {
    default: 'QuizMaster — Online Examination Platform',
    template: '%s | QuizMaster',
  },
  description:
    'Practice MCQ quizzes with timed exams, instant server-side scoring, and detailed per-question review.',
  keywords: [
    'online exam',
    'quiz',
    'MCQ',
    'practice test',
    'QuizMaster',
    'aptitude',
    'programming',
  ],
  authors: [{ name: 'QuizMaster' }],
  openGraph: {
    title: 'QuizMaster — Online Exams Made Simple',
    description:
      'Practice MCQs with instant scoring and full per-question review. Free to use.',
    type: 'website',
    siteName: 'QuizMaster',
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={inter.variable}>
      <body className="min-h-screen bg-slate-50 font-sans text-slate-900 antialiased">
        <AuthProvider>
          <div className="flex min-h-screen flex-col">
            <Navbar />
            <main className="flex-1">{children}</main>
            <Footer />
          </div>
        </AuthProvider>
      </body>
    </html>
  );
}
