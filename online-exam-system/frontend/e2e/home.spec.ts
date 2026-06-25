/**
 * E2E: Exam homepage + exams listing.
 *
 * Verifies PRD §5.1 (homepage) and §5.2 (exam listing): hero, exam
 * cards, navigation work end-to-end.
 */
import { test, expect } from '@playwright/test';

test.describe('Exam homepage', () => {
  test('loads and shows hero section', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('body')).toBeVisible();
    // Should mention exams/quizzes somewhere on the homepage
    await expect(page.getByText(/exam|quiz|test/i).first()).toBeVisible({ timeout: 10000 });
  });

  test('navigation to exams list works', async ({ page }) => {
    await page.goto('/');
    const examsLink = page.getByRole('link', { name: /exams|browse|quizzes/i }).first();
    await expect(examsLink).toBeVisible({ timeout: 10000 });
    await examsLink.click();
    await expect(page).toHaveURL(/\/exams/);
  });

  test('exams page shows multiple exam cards', async ({ page }) => {
    await page.goto('/exams');
    // Wait for exam cards to render (fetched from backend)
    // Each card has a Start button
    const startButtons = page.getByRole('link', { name: /^start$|^begin$/i });
    await expect(startButtons.first()).toBeVisible({ timeout: 15000 });
    const count = await startButtons.count();
    expect(count).toBeGreaterThanOrEqual(3);
  });

  test('footer renders', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('footer')).toBeVisible();
  });
});
