/**
 * Component tests for the exam frontend — ExamCard renders exam summary
 * fields correctly and links to the right URL.
 */
import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import ExamCard from '@/components/ExamCard';
import type { ExamSummary } from '@/lib/types';

const baseExam: ExamSummary = {
  id: 'python-basics',
  name: 'Python Basics',
  description: 'Test your fundamental Python knowledge.',
  category: 'programming',
  difficulty: 'easy',
  duration_minutes: 30,
  question_count: 10,
  total_marks: 20,
  passing_percentage: 40,
};

describe('ExamCard component', () => {
  it('renders the exam name', () => {
    render(<ExamCard exam={baseExam} />);
    expect(screen.getByText('Python Basics')).toBeInTheDocument();
  });

  it('renders the category badge', () => {
    render(<ExamCard exam={baseExam} />);
    expect(screen.getByText('programming')).toBeInTheDocument();
  });

  it('renders the difficulty', () => {
    render(<ExamCard exam={baseExam} />);
    expect(screen.getByText('easy')).toBeInTheDocument();
  });

  it('shows question count', () => {
    render(<ExamCard exam={baseExam} />);
    expect(screen.getByText('10')).toBeInTheDocument();
  });

  it('shows total marks', () => {
    render(<ExamCard exam={baseExam} />);
    // total_marks = 20, rendered in the Marks column
    expect(screen.getByText('20')).toBeInTheDocument();
  });

  it('shows passing percentage', () => {
    render(<ExamCard exam={baseExam} />);
    expect(screen.getByText(/Pass: 40%/)).toBeInTheDocument();
  });

  it('links to /exams/<id> by default', () => {
    render(<ExamCard exam={baseExam} />);
    const link = screen.getByRole('link', { name: 'Start' });
    expect(link).toHaveAttribute('href', '/exams/python-basics');
  });

  it('uses custom CTA label when provided', () => {
    render(<ExamCard exam={baseExam} ctaLabel="Resume" />);
    expect(screen.getByRole('link', { name: 'Resume' })).toBeInTheDocument();
  });
});
