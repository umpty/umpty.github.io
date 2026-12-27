import { expect, test } from 'vitest';
import markup from '../../index.html?raw';
import { fill } from '../../src/fill.ts';

const service = 'https://ask.umpty.org/f/test';

function read(shelf: Parameters<typeof fill>[1], address: string): Document {
  return new DOMParser().parseFromString(fill(markup, shelf, address), 'text/html');
}

test('each program is a place on the shelf, and text stays text', () => {
  const page = read([{ name: 'one', description: '<b>&amp; "two" %shelf%' }], '');
  const link = page.querySelector('.shelf li a');
  expect(link?.getAttribute('href')).toBe('https://github.com/umpty/one');
  expect(link?.querySelector('img')?.getAttribute('src')).toBe('./shelf/one.svg');
  expect(link?.querySelector('span')?.textContent).toBe('<b>&amp; "two" %shelf%');
  expect(page.querySelectorAll('.shelf li')).toHaveLength(2);
});

test('the policy allows the address of the form and nothing else', () => {
  const policy = 'meta[http-equiv]';
  expect(read([], '').querySelector(policy)?.getAttribute('content')).toContain(
    "connect-src 'none'; base-uri 'none'; form-action https://github.com;",
  );
  expect(read([], service).querySelector(policy)?.getAttribute('content')).toContain(
    "connect-src https://ask.umpty.org; base-uri 'none'; form-action https://ask.umpty.org;",
  );
});

test('refuses a page with a gap that nothing fills', () => {
  expect(() => fill('%other%', [], '')).toThrow('the page asks for other');
});
