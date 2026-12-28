import { AxeBuilder } from '@axe-core/playwright';
import { test as base, expect, type Page } from '@playwright/test';
import found from '../../shelf/shelf.json' with { type: 'json' };
import { serve } from './server.ts';

const path = '/';

type Options = {
  /** An address that the test answers itself. What a browser says about that page is not about the site. */
  readonly answered: string;
  /** The test makes a request fail, which every browser logs as an error. */
  readonly refused: boolean;
};

/** A moment after the shelf of the built site was read. */
export function after(minutes: number): Date {
  return new Date(Date.parse(found.at) + minutes * 60_000);
}

type Site = { readonly directory: string; readonly origin: string };

/** A test of the built site. It fails when a page logs an error or asks another origin for anything. */
export const test = base.extend<Options, Site>({
  answered: ['', { option: true }],
  refused: [false, { option: true }],
  directory: ['dist', { option: true, scope: 'worker' }],
  origin: [
    async ({ directory }, use) => {
      const server = await serve(directory, path);
      const address = server.address();
      if (address === null || typeof address === 'string') {
        throw new Error('the server has no port');
      }
      await use(`http://127.0.0.1:${address.port}`);
      server.closeAllConnections();
      server.close();
    },
    { scope: 'worker' },
  ],
  baseURL: async ({ origin }, use) => use(`${origin}${path}`),
  page: async ({ page, origin, answered, refused }, use) => {
    const problems: string[] = [];
    page.on('request', (request) => {
      const own = request.url().startsWith(`${origin}/`);
      if (!own && (answered === '' || !request.url().startsWith(answered))) {
        problems.push(`request to ${request.url()}`);
      }
    });
    page.on('console', (message) => {
      const loud = message.type() === 'error' || message.type() === 'warning';
      const theirs = answered !== '' && page.url().startsWith(answered);
      if (loud && !refused && !theirs) {
        problems.push(message.text());
      }
    });
    page.on('pageerror', (error) => problems.push(error.message));
    await page.clock.setFixedTime(after(10));
    await use(page);
    expect(problems).toEqual([]);
  },
});

/** Checks what is on the page now with axe, in light and in dark. */
export async function expectAccessible(page: Page): Promise<void> {
  for (const colorScheme of ['light', 'dark'] as const) {
    await page.emulateMedia({ colorScheme });
    const { violations } = await new AxeBuilder({ page }).setLegacyMode().analyze();
    const found = violations.map(({ id, nodes }) => `${id}: ${nodes.map((node) => node.html)}`);
    expect(found, colorScheme).toEqual([]);
  }
}

/** Checks that nothing sticks out at the narrowest width that is supported. */
export async function expectFits(page: Page): Promise<void> {
  await page.setViewportSize({ width: 320, height: 640 });
  // The page clips what is too wide, so the width of the document does not show it.
  const sticking = await page
    .locator('body *')
    .evaluateAll((elements) =>
      elements
        .filter((element) => element.getBoundingClientRect().right > window.innerWidth + 0.5)
        .map((element) => element.outerHTML.slice(0, 200)),
    );
  expect(sticking).toEqual([]);
}

export { expect };
