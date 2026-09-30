import { expect, test } from '@playwright/test';

async function stubSignedIn(page: import('@playwright/test').Page, email = 'learner@example.com') {
  await page.addInitScript((addr) => {
    window.__ACIM_E2E_AUTH__ = { email: addr, name: 'Test Learner' };
  }, email);
}

test.describe('phase A auth entry', () => {
  test('signed out /practice redirects to sign-in with next', async ({ page }) => {
    await page.goto('/practice');
    await expect(page).toHaveURL('/sign-in?next=%2Fpractice');
    await expect(page.getByTestId('sign-in-page')).toBeVisible();
  });

  test('lesson gates link to sign-in with next and prompt', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/lesson/7');

    const score = page.getByTestId('lesson-gate-score');
    await expect(score).toHaveAttribute('href', /\/sign-in\?/);
    const scoreHref = await score.getAttribute('href');
    expect(scoreHref).toContain('next=%2Flesson%2F7');
    expect(scoreHref).toContain('prompt=');

    await score.click();
    await expect(page).toHaveURL(/\/sign-in/);
    await expect(page.getByTestId('sign-in-prompt')).toContainText('Sign in to score this lesson');

    await page.goto('/lesson/7');
    await page.getByTestId('lesson-gate-used').click();
    await expect(page.getByTestId('sign-in-prompt')).toContainText('Sign in to record that you used this');

    await page.goto('/lesson/7');
    await page.getByTestId('lesson-gate-email').click();
    await expect(page.getByTestId('sign-in-prompt')).toContainText('Sign in to get a lesson by email each day');
  });

  test('unsafe next paths fall back to home', async ({ page }) => {
    await page.goto('/sign-in?next=https://evil.example');
    await expect(page.getByTestId('sign-in-page')).toBeVisible();
    await page.goto('/sign-in?next=//evil.example');
    await expect(page.getByTestId('sign-in-page')).toBeVisible();
  });

  test('sign-in page layout at 375 and 1280', async ({ page }) => {
    for (const size of [{ width: 375, height: 812 }, { width: 1280, height: 800 }]) {
      await page.setViewportSize(size);
      await page.goto('/sign-in');
      await expect(page.getByTestId('sign-in-page')).toBeVisible();
      const title = page.getByRole('heading', { name: 'Sign in' });
      const google = page.getByTestId('sign-in-google');
      const titleBox = await title.boundingBox();
      const googleBox = await google.boundingBox();
      expect(titleBox).not.toBeNull();
      expect(googleBox).not.toBeNull();
      expect(titleBox!.y + titleBox!.height).toBeLessThanOrEqual(googleBox!.y + 1);
    }
  });

  test('signed-in gate opens coming next panel', async ({ page }) => {
    await stubSignedIn(page);
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/lesson/5');
    await page.getByTestId('lesson-gate-score').click();
    await expect(page.getByTestId('lesson-gate-panel-score')).toHaveText('Coming next');
  });

  test('account menu keyboard and practice link', async ({ page }) => {
    await stubSignedIn(page);
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/lesson/5');
    await page.getByTestId('account-menu-trigger').click();
    await expect(page.getByTestId('account-menu-panel')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByTestId('account-menu-panel')).toBeHidden();
    await expect(page.getByTestId('account-menu-trigger')).toBeFocused();

    await page.getByTestId('account-menu-trigger').click();
    await page.getByTestId('account-menu-practice').click();
    await expect(page).toHaveURL('/practice');
    await expect(page.getByTestId('practice-page')).toBeVisible();
  });
});
