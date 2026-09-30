import { expect, test } from '@playwright/test';

test.describe('study navigation', () => {
  test('lesson list, home resume, about, 404, and header nav', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/lesson/1');

    await page.getByTestId('lesson-list-toggle').click();
    await expect(page.locator('#study-lesson-list')).toBeVisible();
    await page.locator('#study-lesson-list a[href="/lesson/37"]').click();
    await expect(page).toHaveURL('/lesson/37');
    await expect(page.getByTestId('study-header-position')).toHaveText('Lesson 37 of 50');

    await page.getByTestId('lesson-list-toggle').click();
    await expect(page.locator('#study-lesson-list')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.locator('#study-lesson-list')).toBeHidden();
    await expect(page.getByTestId('lesson-list-toggle')).toBeFocused();

    await page.evaluate(() => localStorage.setItem('acim-last-lesson', '37'));
    await page.goto('/');
    await expect(page.getByTestId('study-header-position')).toHaveText('Lesson 37 of 50');

    await page.goto('/about');
    await expect(page.getByTestId('about-page')).toBeVisible();
    await expect(page.getByTestId('about-canonical-link')).toHaveAttribute(
      'href',
      'https://lessons.acim.org',
    );

    await page.goto('/no-such-route');
    await expect(page.getByTestId('not-found-page')).toBeVisible();
    await expect(page.getByTestId('not-found-lessons-link')).toBeVisible();
  });

  test('phone header next with collapsed card', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto('/lesson/37');
    await page.evaluate(() => sessionStorage.setItem('acim-lesson-card-expanded', '0'));
    await page.reload();
    await expect(page.getByTestId('lesson-disclosure')).toHaveAttribute('aria-expanded', 'false');

    await page.getByTestId('study-header-next').click();
    await expect(page).toHaveURL('/lesson/38');
    await expect(page.getByTestId('study-header-position')).toHaveText('Lesson 38 of 50');
  });

  test('navigation screenshots', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/lesson/5');
    await page.getByTestId('lesson-list-toggle').click();
    await page.screenshot({
      path: 'docs/screenshots/nav-desktop-list-open.png',
      fullPage: false,
    });
    await page.keyboard.press('Escape');

    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto('/lesson/5');
    await page.getByTestId('lesson-list-toggle').click();
    await page.screenshot({
      path: 'docs/screenshots/nav-phone-drawer-open.png',
      fullPage: false,
    });
    await page.keyboard.press('Escape');

    await page.evaluate(() => sessionStorage.setItem('acim-lesson-card-expanded', '0'));
    await page.reload();
    await page.screenshot({
      path: 'docs/screenshots/nav-phone-header-collapsed.png',
      fullPage: false,
    });

    await page.goto('/about');
    await page.screenshot({
      path: 'docs/screenshots/nav-about-phone.png',
      fullPage: false,
    });
  });
});
