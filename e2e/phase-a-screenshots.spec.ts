import { devices, expect, test } from '@playwright/test';

async function stubSignedIn(page: import('@playwright/test').Page) {
  await page.addInitScript(() => {
    window.__ACIM_E2E_AUTH__ = { email: 'learner@example.com', name: 'Test Learner' };
  });
}

test.describe('phase A screenshots', () => {
  test('capture phaseA evidence images', async ({ page, browser }) => {
    await page.emulateMedia({ colorScheme: 'light' });
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/lesson/5');
    await expect(page.getByTestId('lesson-card')).toBeVisible();
    await page.screenshot({ path: 'docs/screenshots/phaseA-lesson-desktop.png', fullPage: false });

    const phone = await browser.newContext({ ...devices['iPhone 13'] });
    const phonePage = await phone.newPage();
    await phonePage.emulateMedia({ colorScheme: 'light' });
    await phonePage.goto('/lesson/5');
    await phonePage.evaluate(() => sessionStorage.setItem('acim-lesson-card-expanded', '0'));
    await phonePage.reload();
    await phonePage.screenshot({
      path: 'docs/screenshots/phaseA-lesson-phone-collapsed.png',
      fullPage: false,
    });
    await phonePage.getByRole('button', { name: 'Show the lesson' }).click();
    await phonePage.screenshot({
      path: 'docs/screenshots/phaseA-lesson-phone-expanded.png',
      fullPage: false,
    });

    await page.goto('/lesson/5');
    await page.getByTestId('lesson-list-toggle').click();
    await page.screenshot({
      path: 'docs/screenshots/phaseA-lessons-list-desktop.png',
      fullPage: false,
    });
    await page.keyboard.press('Escape');

    await phonePage.goto('/lesson/5');
    await phonePage.getByTestId('lesson-list-toggle').click();
    await phonePage.screenshot({
      path: 'docs/screenshots/phaseA-lessons-list-phone.png',
      fullPage: false,
    });
    await phone.close();

    await page.goto('/sign-in');
    await page.screenshot({ path: 'docs/screenshots/phaseA-sign-in-desktop.png', fullPage: false });
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto('/sign-in');
    await page.screenshot({ path: 'docs/screenshots/phaseA-sign-in-phone.png', fullPage: false });

    await stubSignedIn(page);
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/lesson/5');
    await page.getByTestId('account-menu-trigger').click();
    await page.screenshot({ path: 'docs/screenshots/phaseA-account-menu.png', fullPage: false });

    const signedOut = await browser.newContext();
    const outPage = await signedOut.newPage();
    await outPage.setViewportSize({ width: 1280, height: 800 });
    await outPage.goto('/lesson/5');
    await outPage.screenshot({ path: 'docs/screenshots/phaseA-gates-signed-out.png', fullPage: false });
    await signedOut.close();

    await page.setViewportSize({ width: 320, height: 640 });
    await page.goto('/lesson/5');
    await page.evaluate(() => sessionStorage.setItem('acim-lesson-card-expanded', '0'));
    await page.reload();
    await page.screenshot({
      path: 'docs/screenshots/phaseA-lesson-320-collapsed.png',
      fullPage: false,
    });

    await page.emulateMedia({ colorScheme: 'dark' });
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto('/lesson/5');
    await page.screenshot({ path: 'docs/screenshots/phaseA-lesson-phone-dark.png', fullPage: false });
  });
});
