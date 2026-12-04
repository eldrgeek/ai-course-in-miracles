import { devices, expect, test } from '@playwright/test';

test('phone layout keeps composer and thread on first screen', async ({ browser }) => {
  const context = await browser.newContext({
    ...devices['iPhone 13'],
  });
  const page = await context.newPage();
  await page.goto('/study');

  const viewport = page.viewportSize();
  expect(viewport).not.toBeNull();

  const composer = page.getByTestId('study-composer');
  await expect(composer).toBeVisible();
  const composerBox = await composer.boundingBox();
  expect(composerBox).not.toBeNull();
  expect(composerBox!.y + composerBox!.height).toBeLessThanOrEqual((viewport?.height ?? 0) + 1);
  expect(composerBox!.x).toBeGreaterThanOrEqual(-1);
  expect(composerBox!.x + composerBox!.width).toBeLessThanOrEqual((viewport?.width ?? 0) + 1);

  const thread = page.getByTestId('study-thread');
  const threadBox = await thread.boundingBox();
  expect(threadBox).not.toBeNull();
  expect(threadBox!.height).toBeGreaterThanOrEqual(200);

  const metrics = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
  }));
  expect(metrics.scrollWidth).toBeLessThanOrEqual(metrics.clientWidth + 1);

  await context.close();
});
