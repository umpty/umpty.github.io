import type { Page } from '@playwright/test';
import { expect, expectAccessible, expectFits, test } from './site.ts';

const service = 'https://ask.umpty.org/f/test';

test.use({ directory: 'dist-service', answered: service });

async function answer(page: Page, status: number): Promise<string[]> {
  const received: string[] = [];
  await page.route(service, async (route) => {
    received.push(route.request().postData() ?? '');
    await route.fulfill({
      status,
      headers: { 'access-control-allow-origin': '*' },
      json: { ok: status === 200 },
    });
  });
  return received;
}

function field(body: string | undefined, name: string): string | undefined {
  return new RegExp(`name="${name}"\\r\\n\\r\\n(.*?)\\r\\n`).exec(body ?? '')?.[1];
}

test('takes the wish, then a mail address, and thanks, with the keyboard alone', async ({
  page,
}) => {
  const received = await answer(page, 200);
  await page.goto('');
  await page.getByLabel('What should umpty make?').focus();
  await page.keyboard.type('A better clock');
  await page.keyboard.press('Enter');
  await expect(page.getByLabel('Mail for an answer?')).toBeFocused();
  expect(received).toEqual([]);
  await expectAccessible(page);
  await page.keyboard.type('ann@example.com');
  await page.keyboard.press('Enter');
  await expect(page.getByText('Thank you')).toBeFocused();
  await expectAccessible(page);
  await expectFits(page);
  expect(received).toHaveLength(1);
  expect(field(received[0], 'wish')).toBe('A better clock');
  expect(field(received[0], 'email')).toBe('ann@example.com');
  expect(field(received[0], '_website')).toBe('');
  expect(field(received[0], '_once')).toMatch(/^\d+(-\d+){3}$/);
});

test('sends without a mail address', async ({ page }) => {
  const received = await answer(page, 200);
  await page.goto('');
  await page.getByLabel('What should umpty make?').fill('A better clock');
  await page.getByRole('button', { name: 'Ask' }).click();
  await page.getByRole('button', { name: 'Send' }).click();
  await expect(page.getByText('Thank you')).toBeVisible();
  expect(received).toHaveLength(1);
});

test.describe('when the service refuses', () => {
  test.use({ refused: true });

  test('says so and sends the same wish again', async ({ page }) => {
    const refusedOnes = await answer(page, 500);
    await page.goto('');
    await page.getByLabel('What should umpty make?').fill('A better clock');
    await page.getByRole('button', { name: 'Ask' }).click();
    await page.getByRole('button', { name: 'Send' }).click();
    await expect(page.getByRole('status')).toHaveText('Not sent');
    await expect(page.getByText('Thank you')).toBeHidden();
    await page.unroute(service);
    const received = await answer(page, 200);
    await page.getByRole('button', { name: 'Again' }).click();
    await expect(page.getByText('Thank you')).toBeVisible();
    expect(field(received[0], 'wish')).toBe('A better clock');
    expect(field(received[0], '_once')).toBe(field(refusedOnes[0], '_once'));
  });
});

test.describe('without scripts', () => {
  test.use({ javaScriptEnabled: false });

  test('the wish is sent at once', async ({ page }) => {
    await page.route(service, (route) =>
      route.fulfill({ contentType: 'text/html', body: '<!doctype html><title>thanks</title>' }),
    );
    await page.goto('');
    await page.getByLabel('What should umpty make?').fill('A better clock');
    const [request] = await Promise.all([
      page.waitForRequest(service),
      page.getByRole('button', { name: 'Ask' }).click(),
    ]);
    expect(request.method()).toBe('POST');
    await expect(page).toHaveTitle('thanks');
  });
});
