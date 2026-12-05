import { expect, test } from '@playwright/test';

// The prompt-first front door, with the model function answering "not
// configured" so the built-in guide answers (the state until the key is set).
test.beforeEach(async ({ page }) => {
  await page.route('**/functions/v1/acim-guide', (r) =>
    r.fulfill({ status: 503, contentType: 'application/json', body: '{"fallback":true}' }),
  );
});

test('the door greets, offers answers and questions, and has one box', async ({ page }) => {
  await page.goto('/?idle=999');
  await expect(page.getByText(/one of the two AI hosts here/)).toBeVisible();
  await expect(page.getByRole('radio', { name: /Bill/ })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Something’s bothering me' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'What is A Course in Miracles?' })).toBeVisible();
  await expect(page.locator('#g-input')).toBeFocused();
});

test('a feeling leads to a lesson, run one step at a time', async ({ page }) => {
  await page.goto('/?idle=999');
  await page.fill('#g-input', 'My coworker took credit for my work and I am furious');
  await page.keyboard.press('Enter');
  await expect(page.getByText('Lesson 5 says:')).toBeVisible();
  await page.getByRole('button', { name: /Yes, let’s try/ }).click();
  await expect(page.getByText('Lesson 5 · step 1 of 3')).toBeVisible();
  for (let i = 0; i < 3; i++) await page.getByRole('button', { name: 'Done', exact: true }).click();
  await expect(page.getByText(/That’s the practice/)).toBeVisible();
  await page.fill('#g-input', 'Maybe I was tired');
  await page.keyboard.press('Enter');
  await expect(page.getByRole('link', { name: /Read lesson 5 in the original/ })).toHaveAttribute(
    'href',
    'https://lessons.acim.org/en/chapters/lesson-5',
  );
  // The device remembers it: a fresh visit offers to continue at lesson 6.
  await page.goto('/?idle=999');
  await expect(page.getByRole('button', { name: 'Continue with lesson 6' })).toBeVisible();
});

test('the model answer is used when the function answers', async ({ page }) => {
  await page.unroute('**/functions/v1/acim-guide');
  await page.route('**/functions/v1/acim-guide', (r) =>
    r.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ reply: 'That sounds lonely. Want to try lesson 41?', offer_lesson: 41 }),
    }),
  );
  await page.goto('/?idle=999');
  await page.fill('#g-input', 'Nobody calls me anymore');
  await page.keyboard.press('Enter');
  await expect(page.getByText('That sounds lonely.')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Try lesson 41' })).toBeVisible();
});

test('the old study pages live at /study', async ({ page }) => {
  await page.goto('/study');
  await expect(page.locator('.study-root, [data-testid="study-header-home"]').first()).toBeVisible();
});
