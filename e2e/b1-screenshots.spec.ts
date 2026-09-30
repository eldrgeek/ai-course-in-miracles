import { devices, expect, test } from '@playwright/test';
import path from 'node:path';

const OUT = path.join('docs', 'screenshots');
const LESSON = 10;

async function clearRun(page: import('@playwright/test').Page) {
  await page.goto('/');
  await page.evaluate(() => localStorage.removeItem('acim-learner-v1:anon'));
}

async function toPractice(page: import('@playwright/test').Page) {
  await page.goto(`/lesson/${LESSON}/run`);
  await page.getByTestId('run-begin').click();
  await page.getByTestId('run-ready').click();
}

test('capture b1 run screenshots', async ({ browser }) => {
  test.setTimeout(120_000);
  const desktop = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  await desktop.route('https://soma-guide.netlify.app/**', (route) => route.abort());
  const phone = await browser.newContext({ ...devices['iPhone 13'] });
  await phone.route('https://soma-guide.netlify.app/**', (route) => route.abort());
  const narrow = await browser.newContext({ viewport: { width: 320, height: 640 } });
  await narrow.route('https://soma-guide.netlify.app/**', (route) => route.abort());

  const page = await desktop.newPage();
  await clearRun(page);

  await page.goto(`/lesson/${LESSON}/run`);
  await page.screenshot({ path: path.join(OUT, 'b1-arrive-desktop-light.png'), fullPage: true });

  await page.getByTestId('run-begin').click();
  await page.screenshot({ path: path.join(OUT, 'b1-prediction-desktop-light.png'), fullPage: true });

  await page.getByTestId('run-ready').click();
  await page.screenshot({ path: path.join(OUT, 'b1-practice-desktop-light.png'), fullPage: true });

  await page.getByTestId('run-step-next').click();
  await page.getByTestId('run-leave').click();
  await page.screenshot({ path: path.join(OUT, 'b1-leave-dialog-desktop-light.png'), fullPage: true });
  await page.getByTestId('run-leave-stay').click();

  for (let i = 0; i < 5; i++) await page.getByTestId('run-step-next').click();
  await page.getByTestId('run-round-later').click();
  await page.screenshot({ path: path.join(OUT, 'b1-notice-desktop-light.png'), fullPage: true });
  await page.getByTestId('run-notice-continue').click();
  await page.screenshot({ path: path.join(OUT, 'b1-optional-desktop-light.png'), fullPage: true });
  await page.getByTestId('run-finish').click();
  await page.screenshot({ path: path.join(OUT, 'b1-close-desktop-light.png'), fullPage: true });

  await page.emulateMedia({ colorScheme: 'dark' });
  await clearRun(page);
  await page.goto(`/lesson/${LESSON}/run`);
  await page.screenshot({ path: path.join(OUT, 'b1-arrive-desktop-dark.png'), fullPage: true });
  await toPractice(page);
  await page.screenshot({ path: path.join(OUT, 'b1-practice-desktop-dark.png'), fullPage: true });

  const phonePage = await phone.newPage();
  await clearRun(phonePage);
  await phonePage.goto(`/lesson/${LESSON}/run`);
  await phonePage.screenshot({ path: path.join(OUT, 'b1-arrive-phone-light.png'), fullPage: true });
  await phonePage.getByTestId('run-begin').click();
  await phonePage.screenshot({ path: path.join(OUT, 'b1-prediction-phone-light.png'), fullPage: true });
  await phonePage.getByTestId('run-ready').click();
  await phonePage.screenshot({ path: path.join(OUT, 'b1-practice-phone-light.png'), fullPage: true });

  const narrowPage = await narrow.newPage();
  await clearRun(narrowPage);
  await toPractice(narrowPage);
  await narrowPage.screenshot({ path: path.join(OUT, 'b1-practice-320-light.png'), fullPage: true });

  await desktop.close();
  await phone.close();
  await narrow.close();
  expect(true).toBe(true);
});
