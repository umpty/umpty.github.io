import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import markup from '../../index.html?raw';
import { fill } from '../../src/fill.ts';
import { merged, refresh } from '../../src/refresh.ts';

const read = '2026-01-02T03:00:00Z';
const hour = 3_600_000;
const later = Date.parse(read) + 2 * hour;
const key = 'umpty.github.io:shelf';
const mark = `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="9" height="9"/>')}`;
const hostile = '<img src=x onerror=alert(1)> & "two"';

function pull(name: string, title = 'Release v1.0.0', at = '2026-01-02T03:30:00Z'): object {
  return {
    title,
    repository_url: `https://api.github.com/repos/umpty/${name}`,
    pull_request: { merged_at: at },
  };
}

type Answers = { items?: readonly unknown[]; status?: number; branches?: readonly string[] };

/** Answers as GitHub does. Every other address is not there. */
function answer({ items = [], status = 200, branches = [] }: Answers) {
  const fetched = vi.fn(async (address: string) => {
    if (address === './waiting.json') {
      return Response.json({
        waiting: [
          { name: 'two', description: hostile },
          { name: 'three', description: 'Third' },
        ],
        left: ['canary'],
      });
    }
    if (address.startsWith('https://api.github.com/')) {
      return Response.json({ items }, { status });
    }
    const name = /umpty\/(.+)\/release\/README\.md$/.exec(address)?.[1] ?? '';
    return new Response(null, { status: branches.includes(name) ? 200 : 404 });
  });
  vi.stubGlobal('fetch', fetched);
  return () =>
    fetched.mock.calls.filter(([address]) => address.startsWith('https://api.github.com/')).length;
}

function names(): (string | null)[] {
  return Array.from(document.querySelectorAll('.shelf b'), ({ textContent }) => textContent);
}

beforeEach(() => {
  localStorage.removeItem(key);
  const shelf = [{ name: 'one', description: 'First' }];
  const page = fill(markup, { at: read, shelf }, '').replaceAll('./shelf/one.svg', mark);
  document.body.replaceWith(new DOMParser().parseFromString(page, 'text/html').body);
});

afterEach(() => vi.unstubAllGlobals());

test('a list of less than an hour asks nobody', async () => {
  answer({ items: [pull('two')], branches: ['two'] });
  await refresh(document, Date.parse(read) + hour - 1);
  expect(fetch).not.toHaveBeenCalled();
  expect(names()).toEqual(['one']);
});

test('an old list gets what was released since, and text stays text', async () => {
  answer({ items: [pull('one'), pull('two'), pull('canary')], branches: ['one', 'two', 'canary'] });
  await refresh(document, later);
  expect(names()).toEqual(['two', 'one']);
  const link = document.querySelector('.shelf li a');
  expect(link?.getAttribute('href')).toBe('https://github.com/umpty/two');
  expect(link?.querySelector('span')?.textContent).toBe(hostile);
  expect(link?.querySelectorAll('img')).toHaveLength(1);
});

test('a merged pull request without a release is not on the shelf', async () => {
  answer({ items: [pull('two'), pull('three')], branches: ['three'] });
  await refresh(document, later);
  expect(names()).toEqual(['three', 'one']);
});

test('a program that is newer than the list has no description', async () => {
  answer({ items: [pull('four')], branches: ['four'] });
  await refresh(document, later);
  expect(names()).toEqual(['four', 'one']);
  expect(document.querySelector('.shelf span')?.textContent).toBe('');
});

test('a second visit within the hour uses what was found', async () => {
  const asked = answer({ items: [pull('two')], branches: ['two'] });
  await refresh(document, later);
  document.querySelector('.shelf li')?.remove();
  await refresh(document, later + hour - 1);
  expect(names()).toEqual(['two', 'one']);
  expect(asked()).toBe(1);
  await refresh(document, later + hour);
  expect(asked()).toBe(2);
  expect(names()).toEqual(['two', 'one']);
});

test('a limit that is reached changes nothing, and is not tried again within the hour', async () => {
  const asked = answer({ status: 403 });
  await refresh(document, later);
  await refresh(document, later + hour - 1);
  expect(asked()).toBe(1);
  expect(names()).toEqual(['one']);
});

test('a failure keeps what an earlier visit found', async () => {
  localStorage.setItem(key, JSON.stringify({ at: 0, names: ['two', '../x', 7] }));
  answer({ status: 429 });
  await refresh(document, later);
  expect(names()).toEqual(['two', 'one']);
});

test('no network changes nothing', async () => {
  vi.stubGlobal('fetch', () => Promise.reject(new TypeError('offline')));
  await refresh(document, later);
  expect(names()).toEqual(['one']);
});

test('works without storage', async () => {
  answer({ items: [pull('two')], branches: ['two'] });
  vi.stubGlobal('localStorage', undefined);
  await refresh(document, later);
  expect(names()).toEqual(['two', 'one']);
});

test('an answer of another server than expected changes nothing', async () => {
  answer({ items: [pull('two')] });
  const plain = fetch;
  vi.stubGlobal('fetch', (address: string) =>
    address.endsWith('README.md') ? new Response(null, { status: 500 }) : plain(address),
  );
  await refresh(document, later);
  expect(names()).toEqual(['one']);
});

test('only names and titles of real releases count, the newest first', () => {
  const items = [
    pull('older', 'Release v0.1.0', '2026-01-01T00:00:00Z'),
    pull('newer', 'Release v0.2.0', '2026-01-02T00:00:00Z'),
    pull('newer', 'Release v0.1.0', '2026-01-01T12:00:00Z'),
    pull('early', 'Release v1.0.0-rc.1'),
    pull('words', 'Release only from umpty'),
    pull('open', 'Release v1.0.0', ''),
    pull('../../evil'),
    pull('<b>x'),
    pull('one/two'),
    { ...pull('x'), repository_url: 'https://api.github.com/repos/other/x' },
    { title: 'Release v1.0.0' },
    null,
    'text',
  ];
  expect(merged({ items })).toEqual(['newer', 'older']);
  expect(merged({ items: 'none' })).toEqual([]);
});
