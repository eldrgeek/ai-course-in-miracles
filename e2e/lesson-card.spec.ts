import { expect, test } from '@playwright/test';

test('lesson 2 switches voices and opens canonical link', async ({ page, context }) => {
  await page.goto('/lesson/2');

  const body = page.getByTestId('lesson-voice-body');
  await expect(body).toContainText('automatic step');

  await page.getByTestId('voice-classic').click();
  await expect(body).toContainText('hand the pen back');

  await page.getByTestId('voice-buddhist').click();
  await expect(body).toContainText('labelling without a Teacher');

  const [newPage] = await Promise.all([
    context.waitForEvent('page'),
    page.getByTestId('read-original-link').click(),
  ]);
  await newPage.waitForLoadState('domcontentloaded');
  expect(newPage.url()).toBe('https://lessons.acim.org/en/chapters/lesson-2');
});
