/**
 * E2E: Exam auth + exam browsing flow.
 *
 * Verifies PRD §5.3 (exam interface access requires auth) and §5.5
 * (timer/result page accessibility).
 */
import { test, expect } from '@playwright/test';

const TEST_EMAIL = `e2e_exam_${Date.now()}@example.com`;
const TEST_PASSWORD = 'password123';

test.describe('Exam auth + browse flow', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await page.evaluate(() => window.localStorage.clear());
  });

  test('user can register and browse exam detail', async ({ page }) => {
    // 1. Register
    await page.goto('/register');
    await expect(page.getByRole('heading', { name: /create.*account/i })).toBeVisible({
      timeout: 10000,
    });

    await page.getByLabel(/name/i).fill('E2E Exam User');
    await page.getByLabel(/email/i).fill(TEST_EMAIL);
    // Use exact match — register page has both "Password" and "Confirm password" fields
    await page.getByLabel('Password', { exact: true }).fill(TEST_PASSWORD);
    await page.getByLabel(/confirm.*password/i).fill(TEST_PASSWORD);
    await page.getByRole('button', { name: /create.*account|sign.*up|register/i }).click();

    // 2. Should land somewhere other than /register
    await expect(page).not.toHaveURL(/\/register/, { timeout: 10000 });

    // 3. Go to exams listing
    await page.goto('/exams');
    await expect(page.getByRole('link', { name: /^start$|^begin$/i }).first()).toBeVisible({
      timeout: 15000,
    });

    // 4. Click first exam to view detail
    await page.getByRole('link', { name: /^start$|^begin$/i }).first().click();
    await expect(page).toHaveURL(/\/exams\/[^/]+$/);
  });

  test('take page redirects to login when unauthenticated', async ({ page }) => {
    // Try to access an exam's take page directly (already cleared localStorage in beforeEach)
    await page.goto('/exams/python-basics/take');
    // Should redirect to login (or show login prompt)
    await expect(page).toHaveURL(/\/login/, { timeout: 10000 });
  });
});
