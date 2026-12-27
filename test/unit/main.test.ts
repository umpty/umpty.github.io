import { expect, test } from 'vitest';
import markup from '../../index.html?raw';
import { fill } from '../../src/fill.ts';
import { service } from '../../src/service.ts';

test('the script of the page finds everything it needs', async () => {
  const page = new DOMParser().parseFromString(
    fill(markup, { at: new Date().toISOString(), shelf: [] }, service),
    'text/html',
  );
  document.body.replaceWith(page.body);
  await import('../../src/main.ts');
  document.querySelector<HTMLElement>('#free')?.click();
  expect(document.activeElement?.id).toBe('wish');
});
