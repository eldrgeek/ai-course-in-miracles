import { devices, expect, test } from '@playwright/test';

const GUIDE_STUB_REPLY = 'The guide is not connected yet.';

async function expectNoHorizontalScroll(page: import('@playwright/test').Page) {
  const metrics = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
  }));
  expect(metrics.scrollWidth).toBeLessThanOrEqual(metrics.clientWidth + 1);
}

test.describe('study one-screen layout', () => {
  test('desktop layout screenshot and send flow', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'light' });
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/');

    await expect(page.getByTestId('study-screen')).toBeVisible();
    await expect(page.getByTestId('lesson-card')).toBeVisible();
    await expect(page.getByTestId('study-composer')).toBeVisible();
    await expectNoHorizontalScroll(page);

    await page.getByTestId('study-composer').fill('Hello guide');
    await page.getByTestId('study-send').click();

    await expect(page.getByTestId('thread-user')).toContainText('Hello guide');
    const guide = page.getByTestId('thread-guide');
    await expect(guide).toContainText(GUIDE_STUB_REPLY);
    await expect(guide.locator('.chat-ai-label')).toHaveText('AI');

    await page.screenshot({ path: 'docs/screenshots/step3-desktop-1280x800.png', fullPage: true });
  });

  test('desktop dark screenshot', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'dark' });
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/');
    await expect(page.getByTestId('lesson-card')).toBeVisible();
    await page.screenshot({ path: 'docs/screenshots/step3-desktop-dark.png', fullPage: true });
  });

  test('phone layout screenshots', async ({ browser }) => {
    const context = await browser.newContext({
      ...devices['iPhone 13'],
    });
    const page = await context.newPage();
    await page.emulateMedia({ colorScheme: 'light' });
    await page.goto('/');

    await expect(page.getByTestId('study-screen')).toBeVisible();
    await expectNoHorizontalScroll(page);
    await page.screenshot({
      path: 'docs/screenshots/step3-phone-375x812.png',
      fullPage: false,
    });

    await page.getByTestId('lesson-disclosure').click();
    await expect(page.getByTestId('lesson-disclosure')).toHaveAttribute('aria-expanded', 'true');
    await page.screenshot({
      path: 'docs/screenshots/step3-phone-375x812-expanded.png',
      fullPage: false,
    });

    await page.emulateMedia({ colorScheme: 'dark' });
    await page.reload();
    await page.screenshot({
      path: 'docs/screenshots/step3-phone-375x812-dark.png',
      fullPage: false,
    });

    await context.close();
  });

  test('Shift+Enter adds a line; Enter sends', async ({ page }) => {
    await page.goto('/');
    const box = page.getByTestId('study-composer');
    await box.fill('Line one');
    await box.press('Shift+Enter');
    await box.type('Line two');
    await expect(box).toHaveValue('Line one\nLine two');
    await box.press('Enter');
    await expect(page.getByTestId('thread-user')).toContainText('Line one');
    await expect(page.getByTestId('thread-user')).toContainText('Line two');
  });
});
