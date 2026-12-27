import type { Page } from '@playwright/test';
import { after, expect, expectAccessible, expectFits, test } from './site.ts';

const asked = 'https://api.github.com/search/issues';
const files = 'https://raw.githubusercontent.com/umpty/';
const mark =
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 9 9"><path fill="#f0f" d="M0 0h9v9H0z"/></svg>';
const open = { 'access-control-allow-origin': '*' };

test.use({ answered: 'https://' });

type Answers = { status?: number; marks?: boolean };

/** GitHub with a release of `brandnew` that the built shelf does not have. */
async function github(page: Page, { status = 200, marks = true }: Answers = {}) {
  const requests: string[] = [];
  await page.route(/^https:/, async (route) => {
    const address = route.request().url();
    requests.push(address);
    if (address.startsWith(asked)) {
      const item = {
        title: 'Release v0.1.0',
        repository_url: 'https://api.github.com/repos/umpty/brandnew',
        pull_request: { merged_at: after(5).toISOString() },
      };
      await route.fulfill({ status, headers: open, json: { items: [item] } });
    } else if (address === `${files}brandnew/release/README.md`) {
      await route.fulfill({ headers: open, body: '' });
    } else if (marks && address === `${files}brandnew/release/.github/logo.svg`) {
      await route.fulfill({ headers: open, contentType: 'image/svg+xml', body: mark });
    } else {
      await route.fulfill({ status: 404, headers: open, body: '' });
    }
  });
  await page.clock.setFixedTime(after(120));
  return requests;
}

const first = '.shelf li:first-child';

test('an old shelf gets the new release, with one question an hour', async ({ page }) => {
  const requests = await github(page);
  await page.goto('');
  await expect(page.locator(`${first} b`)).toHaveText('brandnew');
  await expect(page.locator(`${first} img`)).toHaveJSProperty('complete', true);
  await expect(page.locator(`${first} img`)).toHaveAttribute('src', /^https:\/\/raw\./);
  await expectAccessible(page);
  await expectFits(page);
  await page.reload();
  await expect(page.locator(`${first} b`)).toHaveText('brandnew');
  expect(requests.filter((address) => address.startsWith(asked))).toHaveLength(1);
  expect(
    requests.filter((address) => ![asked, files].some((own) => address.startsWith(own))),
  ).toEqual([]);
});

test.describe('when something is refused', () => {
  test.use({ refused: true });

  test('a program without a mark gets the neutral face', async ({ page }) => {
    await github(page, { marks: false });
    await page.goto('');
    await expect(page.locator(`${first} b`)).toHaveText('brandnew');
    await expect(page.locator(`${first} img`)).toHaveAttribute('src', /logo-.*\.svg$/);
    await expect(page.locator(`${first} img`)).not.toHaveJSProperty('naturalWidth', 0);
  });

  for (const name of ['the limit is reached', 'there is no network']) {
    test(`the shelf stays as it was built when ${name}`, async ({ page }) => {
      const requests = await github(page, { status: 403 });
      if (name === 'there is no network') {
        await page.route(/^https:/, (route) => {
          requests.push(route.request().url());
          return route.abort();
        });
      }
      await page.goto('');
      const before = await page.locator('.shelf li').count();
      await expect.poll(() => requests.length).toBe(1);
      await page.waitForLoadState('networkidle');
      expect(await page.locator('.shelf li').count()).toBe(before);
      await expect(page.getByText('brandnew')).toHaveCount(0);
      await expect(page.getByRole('status')).toHaveText(/^Useful software/);
    });
  }
});
