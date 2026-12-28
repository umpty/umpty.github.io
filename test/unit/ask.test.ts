import { afterEach, expect, test, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import markup from '../../index.html?raw';
import { listen } from '../../src/ask.ts';
import { fill } from '../../src/fill.ts';

function open(service: string): HTMLFormElement {
  const page = new DOMParser().parseFromString(
    fill(markup, { at: '', shelf: [] }, service),
    'text/html',
  );
  document.body.replaceWith(page.body);
  listen(document);
  const form = document.querySelector('form');
  if (form === null) {
    throw new Error('the page has no form');
  }
  return form;
}

const service = 'https://ask.umpty.org/f/test';

afterEach(() => vi.unstubAllGlobals());

test('a second click while sending is not a second wish', async () => {
  const answers: ((response: Response) => void)[] = [];
  const fetched = vi.fn(() => new Promise<Response>((done) => answers.push(done)));
  vi.stubGlobal('fetch', fetched);
  const form = open(service);
  await userEvent.fill(document.querySelector('#wish') ?? form, 'A better clock');
  form.requestSubmit();
  form.requestSubmit();
  form.requestSubmit();
  expect(form.ariaBusy).toBe('true');
  expect(fetched).toHaveBeenCalledTimes(1);
  answers[0]?.(new Response('{"ok":true}'));
  await vi.waitFor(() => expect(document.activeElement?.textContent).toBe('Thank you'));
  document.querySelector<HTMLElement>('#free')?.click();
  expect(document.activeElement?.id).toBe('thanks');
});

test('says that nothing was sent when nobody answers', async () => {
  vi.stubGlobal('fetch', () => Promise.reject(new TypeError('offline')));
  const form = open(service);
  await userEvent.fill(document.querySelector('#wish') ?? form, 'A better clock');
  form.requestSubmit();
  form.requestSubmit();
  await vi.waitFor(() => expect(document.querySelector('#state')?.textContent).toBe('Not sent'));
  expect(form.ariaBusy).toBeNull();
});

test('the free place leads to the line in a form for issues too', () => {
  open('');
  document.querySelector<HTMLElement>('#free')?.click();
  expect(document.activeElement?.id).toBe('wish');
});

test('refuses a page without a form', () => {
  document.body.replaceChildren();
  expect(() => listen(document)).toThrow('the page has no #ask');
});
