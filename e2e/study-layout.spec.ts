import { devices, expect, test, type Page } from '@playwright/test';

const GUIDE_STUB_REPLY = 'The guide is not connected yet.';

type Box = { x: number; y: number; width: number; height: number };

function boxesIntersect(a: Box, b: Box): boolean {
  return !(
    a.x + a.width <= b.x ||
    b.x + b.width <= a.x ||
    a.y + a.height <= b.y ||
    b.y + b.height <= a.y
  );
}

async function waitForFeedbackChip(page: Page) {
  await expect(page.locator('.soma-feedback-tab')).toBeVisible();
}

async function feedbackChipBox(page: Page): Promise<Box> {
  const box = await page.locator('.soma-feedback-tab').boundingBox();
  expect(box).not.toBeNull();
  return box as Box;
}

async function expectChipClearOfStudyTargets(page: Page) {
  await waitForFeedbackChip(page);
  const chip = await feedbackChipBox(page);

  const headerContentRight = await page.locator('.study-header-inner').evaluate((el) => {
    return el.getBoundingClientRect().right;
  });

  expect(chip.x).toBeGreaterThanOrEqual(headerContentRight - 2);

  const headerControls = page.locator(
    '.study-header-app, .study-header-btn, .study-header-link, .study-header-position, .study-header-arrow:not(.study-header-arrow--disabled)',
  );
  const controlCount = await headerControls.count();
  for (let i = 0; i < controlCount; i++) {
    const control = headerControls.nth(i);
    if (!(await control.isVisible())) continue;
    const box = await control.boundingBox();
    if (!box || box.width === 0 || box.height === 0) continue;
    expect(boxesIntersect(chip, box)).toBe(false);
  }

  for (const testId of ['lesson-card', 'study-thread', 'study-composer', 'study-send'] as const) {
    const target = await page.getByTestId(testId).boundingBox();
    if (!target || target.width === 0 || target.height === 0) continue;
    expect(boxesIntersect(chip, target)).toBe(false);
  }
}

async function expandLessonCard(page: Page) {
  await page.evaluate(() => sessionStorage.removeItem('acim-lesson-card-expanded'));
  await page.reload();
  await page.getByRole('button', { name: 'Show the lesson' }).click();
  await expect(page.getByTestId('lesson-disclosure')).toHaveAttribute('aria-expanded', 'true');
}

async function expectNoHorizontalScroll(page: Page) {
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
    await page.evaluate(() => sessionStorage.removeItem('acim-lesson-card-expanded'));
    await page.reload();

    await expect(page.getByTestId('study-screen')).toBeVisible();
    await expectNoHorizontalScroll(page);
    await page.screenshot({
      path: 'docs/screenshots/step3-phone-375x812.png',
      fullPage: false,
    });

    await page.getByRole('button', { name: 'Show the lesson' }).click();
    await expect(page.getByTestId('lesson-disclosure')).toHaveAttribute('aria-expanded', 'true');
    await page.screenshot({
      path: 'docs/screenshots/step3-phone-375x812-expanded.png',
      fullPage: false,
    });

    await page.emulateMedia({ colorScheme: 'dark' });
    await page.reload();
    await expandLessonCard(page);
    await page.screenshot({
      path: 'docs/screenshots/step3-phone-375x812-dark.png',
      fullPage: false,
    });

    await context.close();
  });

  test('feedback chip stays clear of study content', async ({ page }) => {
    const viewports = [
      { width: 1280, height: 800 },
      { width: 768, height: 1024 },
      { width: 375, height: 812 },
      { width: 320, height: 640 },
    ];

    for (const size of viewports) {
      await page.setViewportSize(size);
      await page.goto('/');
      await expectChipClearOfStudyTargets(page);
    }
  });

  test('feedback chip opens the feedback form', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto('/');
    await waitForFeedbackChip(page);
    await page.locator('.soma-feedback-tab').click();
    await expect(page.locator('.soma-feedback-textarea')).toBeVisible();
    await expect(page.locator('.soma-feedback-textarea')).toHaveAttribute(
      'placeholder',
      'What should we change? Be as specific as you can.',
    );
  });

  test('expanded lesson card fills space above composer on phone', async ({ page }) => {
    for (const size of [
      { width: 375, height: 812 },
      { width: 320, height: 640 },
    ]) {
      await page.setViewportSize(size);
      await page.goto('/');
      await expandLessonCard(page);

      const voice = page.getByTestId('lesson-voice-body');
      const steps = page.getByTestId('lesson-practice-steps');
      const voiceBox = await voice.boundingBox();
      const stepsBox = await steps.boundingBox();
      expect(voiceBox).not.toBeNull();
      expect(stepsBox).not.toBeNull();
      const visibleSpan =
        Math.max(voiceBox!.y + voiceBox!.height, stepsBox!.y + stepsBox!.height) -
        Math.min(voiceBox!.y, stepsBox!.y);
      expect(visibleSpan).toBeGreaterThanOrEqual(350);

      const paneBox = await page.locator('.study-card-pane').boundingBox();
      expect(paneBox).not.toBeNull();
      expect(paneBox!.height).toBeGreaterThanOrEqual(350);

      const composer = page.getByTestId('study-composer');
      const composerBox = await composer.boundingBox();
      const viewport = page.viewportSize();
      expect(composerBox).not.toBeNull();
      expect(composerBox!.y + composerBox!.height).toBeLessThanOrEqual((viewport?.height ?? 0) + 1);
    }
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

  test('composer stays short at common viewports', async ({ page }) => {
    const sizes = [
      { width: 800, height: 600, shot: 'docs/screenshots/nav-composer-800x600.png' },
      { width: 768, height: 1024 },
      { width: 1280, height: 800 },
      { width: 375, height: 812 },
    ];

    for (const size of sizes) {
      await page.setViewportSize({ width: size.width, height: size.height });
      await page.goto('/');
      const composer = page.getByTestId('study-composer');
      await composer.fill('One line');
      const box = await composer.boundingBox();
      const viewport = page.viewportSize();
      expect(box).not.toBeNull();
      expect(box!.height).toBeLessThan(160);
      expect(box!.y + box!.height).toBeLessThanOrEqual((viewport?.height ?? 0) + 1);

      if (size.shot) {
        await page.screenshot({ path: size.shot, fullPage: false });
      }

      await composer.fill('Line one\nLine two\nLine three\nLine four\nLine five\nLine six\nLine seven');
      await composer.evaluate((el) => {
        el.dispatchEvent(new Event('input', { bubbles: true }));
      });
      const tallBox = await composer.boundingBox();
      expect(tallBox).not.toBeNull();
      expect(tallBox!.height).toBeLessThan(200);
    }
  });
});
