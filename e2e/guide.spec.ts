import { expect, test } from '@playwright/test';

// The prompt-first front door, with the model function answering "not
// configured" so the built-in guide answers (the state until the key is set).
test.beforeEach(async ({ page }) => {
  await page.route('**/functions/v1/acim-guide', (r) =>
    r.fulfill({ status: 503, contentType: 'application/json', body: '{"fallback":true}' }),
  );
});

test('first visit asks who to talk with, and says plainly they are not the scribes', async ({ page }) => {
  await page.goto('/?idle=999');
  await expect(page.getByRole('heading', { name: 'Who would you like to talk with?' })).toBeVisible();
  await expect(page.getByText(/They are not Helen Schucman and Bill Thetford/)).toBeVisible();
  await expect(page.getByText('An AI, not Bill Thetford')).toBeVisible();
  await page.getByRole('button', { name: /Talk with Bill/ }).click();
  await expect(page.getByText(/I’m Bill, an AI host here/)).toBeVisible();
  await expect(page.getByText('Bill · AI host, not Bill Thetford')).toBeVisible();
  await expect(page.getByText('You can switch any time')).toBeVisible();
  await expect(page.getByRole('button', { name: 'What is A Course in Miracles?' })).toBeVisible();
  await expect(page.locator('#g-input')).toBeFocused();
});

test('a second visit opens differently, and does not ask who again', async ({ page }) => {
  await page.goto('/?idle=999');
  await page.getByRole('button', { name: /Talk with Helen/ }).click();
  const first = await page.locator('.g-hello .g-q').innerText();
  const seen = new Set([first]);
  for (let i = 0; i < 3; i++) {
    await page.goto('/?idle=999');
    await expect(page.getByText(/^(Welcome back|Hello again|Good to see you again)/)).toBeVisible();
    const q = await page.locator('.g-hello .g-q').innerText();
    expect(seen.has(q), `visit ${i + 2} repeated “${q}”`).toBe(false);
    seen.add(q);
  }
});

async function choose(page: import('@playwright/test').Page) {
  await page.goto('/?idle=999');
  await page.getByRole('button', { name: /Talk with Helen/ }).click();
}

test('a feeling leads to a lesson, run one step at a time', async ({ page }) => {
  await choose(page);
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
  // The device remembers it: the next visit can ask after lesson 5.
  await page.goto('/?idle=999');
  await page.fill('#g-input', 'continue');
  await page.keyboard.press('Enter');
  await expect(page.getByText('Lesson 6 · step 1 of', { exact: false })).toBeVisible();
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
  await choose(page);
  await page.fill('#g-input', 'Nobody calls me anymore');
  await page.keyboard.press('Enter');
  await expect(page.getByText('That sounds lonely.')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Try lesson 41' })).toBeVisible();
});

test('a question chip goes to the model, with the host’s opening question in context', async ({ page }) => {
  let body: { turns: { role: string; text: string }[]; host: string } | null = null;
  await page.unroute('**/functions/v1/acim-guide');
  await page.route('**/functions/v1/acim-guide', (r) => {
    body = r.request().postDataJSON();
    return r.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ reply: 'It says what we see is shaped by the mind. What drew you?', offer_lesson: 0 }),
    });
  });
  await page.goto('/?idle=999');
  await page.getByRole('button', { name: /Talk with Bill/ }).click();
  await page.getByRole('button', { name: 'What is A Course in Miracles?' }).click();
  await expect(page.getByText('It says what we see is shaped by the mind.')).toBeVisible();
  expect(body!.host).toBe('bill');
  expect(body!.turns[0].role).toBe('guide');
  expect(body!.turns[0].text).toMatch(/I’m Bill/);
});

test('the old study pages live at /study', async ({ page }) => {
  await page.goto('/study');
  await expect(page.locator('.study-root, [data-testid="study-header-home"]').first()).toBeVisible();
});

test('the old Tandem overlay is gone', async ({ page }) => {
  await page.goto('/?idle=999');
  await page.waitForTimeout(1500);
  await expect(page.locator('#soma-guide')).toHaveCount(0);
  await expect(page.getByText('Ask Tandem')).toHaveCount(0);
});
