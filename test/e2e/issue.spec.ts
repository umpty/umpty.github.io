import { expect, test } from './site.ts';

const issues = 'https://github.com/umpty/umpty.github.io/issues/new';

test.use({ directory: 'dist-issue', answered: issues });

for (const javaScriptEnabled of [true, false]) {
  test.describe(javaScriptEnabled ? 'with scripts' : 'without scripts', () => {
    test.use({ javaScriptEnabled });

    test('the wish becomes the title of an issue', async ({ page }) => {
      await page.route(`${issues}**`, (route) =>
        route.fulfill({ contentType: 'text/html', body: '<!doctype html><title>issue</title>' }),
      );
      await page.goto('');
      await page.getByLabel('What should umpty make?').fill('A & B, "50%" cheaper?');
      await page.getByRole('button', { name: 'Ask on GitHub' }).click();
      await expect(page).toHaveTitle('issue');
      const asked = new URL(page.url()).searchParams;
      expect([...asked]).toEqual([
        ['title', 'A & B, "50%" cheaper?'],
        ['template', 'wish.yml'],
      ]);
    });
  });
}

test('an empty wish goes nowhere', async ({ page }) => {
  await page.goto('');
  const wish = page.getByLabel('What should umpty make?');
  await wish.fill('   ');
  await wish.press('Enter');
  await expect(wish).toBeFocused();
  await expect(page).toHaveTitle('umpty');
});

test('the free place leads back to the line', async ({ page }) => {
  await page.goto('');
  await page.getByRole('link', { name: 'This place is free' }).click();
  await expect(page.getByLabel('What should umpty make?')).toBeFocused();
  await expect(page.getByLabel('What should umpty make?')).toBeInViewport();
});
