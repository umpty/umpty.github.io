import neutral from '../.github/logo.svg';
import type { Entry } from './fill.ts';

const hour = 3_600_000;
const patience = 10_000;
const most = 20;
const key = 'umpty.github.io:shelf';
const repositories = 'https://api.github.com/repos/umpty/';
const search = `https://api.github.com/search/issues?${new URLSearchParams({
  q: 'org:umpty is:pr is:merged Release in:title',
  sort: 'updated',
  per_page: '100',
})}`;

type Fields = Readonly<Record<string, unknown>>;

function fields(value: unknown): Fields {
  return typeof value === 'object' && value !== null ? { ...value } : {};
}

function list(value: unknown): readonly unknown[] {
  return Array.isArray(value) ? value : [];
}

function isName(value: unknown): value is string {
  return typeof value === 'string' && /^[a-z][a-z0-9-]{0,99}$/.test(value);
}

async function ask(address: string): Promise<Fields> {
  const response = await fetch(address, { signal: AbortSignal.timeout(patience) });
  if (!response.ok) {
    throw new Error(`${address} answers ${response.status}`);
  }
  return fields(await response.json());
}

/** The names in merged pull requests that release something, the newest first. */
export function merged(answer: Fields): string[] {
  const names = list(answer['items'])
    .map(fields)
    .filter(({ title }) => typeof title === 'string' && /^Release v\d+\.\d+\.\d+$/.test(title))
    .map((pull) => {
      const at = fields(pull['pull_request'])['merged_at'];
      const address = pull['repository_url'];
      const own = typeof address === 'string' && address.startsWith(repositories);
      return {
        at: typeof at === 'string' ? Date.parse(at) : Number.NaN,
        name: own ? address.slice(repositories.length) : '',
      };
    })
    .filter(({ at, name }) => !Number.isNaN(at) && isName(name))
    .sort((one, other) => other.at - one.at)
    .map(({ name }) => name);
  return [...new Set(names)];
}

function branch(name: string): string {
  return `https://raw.githubusercontent.com/umpty/${name}/release`;
}

/** A merged pull request is only a plan. The branch `release` exists once there is a release. */
async function isReleased(name: string): Promise<boolean> {
  const signal = AbortSignal.timeout(patience);
  const { ok, status } = await fetch(`${branch(name)}/README.md`, { method: 'HEAD', signal });
  if (!ok && status !== 404) {
    throw new Error(`nobody knows whether ${name} is released`);
  }
  return ok;
}

type Memory = { readonly at: number; readonly names: readonly string[] };

function recall(): Memory {
  try {
    const { at, names } = fields(JSON.parse(localStorage.getItem(key) ?? ''));
    return { at: typeof at === 'number' ? at : 0, names: list(names).filter(isName) };
  } catch {
    return { at: 0, names: [] };
  }
}

function remember(memory: Memory): void {
  try {
    localStorage.setItem(key, JSON.stringify(memory));
  } catch {
    // Without storage the next visit asks again.
  }
}

function isOld(at: number, now: number): boolean {
  return !(at <= now && now - at < hour);
}

type Known = { readonly shown: ReadonlySet<string>; readonly left: ReadonlySet<unknown> };

/** Asks GitHub at most once an hour, also when it does not answer. */
async function released({ shown, left }: Known, now: number): Promise<readonly string[]> {
  const memory = recall();
  if (!isOld(memory.at, now)) {
    return memory.names;
  }
  remember({ at: now, names: memory.names });
  try {
    const names = merged(await ask(search)).filter((name) => !shown.has(name) && !left.has(name));
    const checked = await Promise.all(
      names.slice(0, most).map(async (name) => ((await isReleased(name)) ? [name] : [])),
    );
    remember({ at: now, names: checked.flat() });
    return checked.flat();
  } catch {
    return memory.names;
  }
}

async function place(page: Document, { name, description }: Entry): Promise<HTMLLIElement> {
  const mark = page.createElement('img');
  mark.width = 200;
  mark.height = 200;
  mark.alt = '';
  mark.src = `${branch(name)}/.github/logo.svg`;
  await mark.decode().catch(() => {
    mark.src = neutral;
  });
  const title = page.createElement('b');
  title.textContent = name;
  const text = page.createElement('span');
  text.textContent = description;
  const link = page.createElement('a');
  link.href = `https://github.com/umpty/${name}`;
  link.append(mark, title, text);
  const item = page.createElement('li');
  item.append(link);
  return item;
}

async function update(page: Document, now: number): Promise<void> {
  const shelf = page.querySelector<HTMLElement>('#places');
  if (shelf === null || !isOld(Date.parse(shelf.dataset['read'] ?? ''), now)) {
    return;
  }
  const built = await ask('./waiting.json');
  const waiting = list(built['waiting']).map(fields);
  const shown = new Set(Array.from(shelf.querySelectorAll('b'), ({ textContent }) => textContent));
  const left = new Set(list(built['left']));
  const names = (await released({ shown, left }, now)).filter(
    (name) => !shown.has(name) && !left.has(name),
  );
  const places = names.map((name) => {
    const description = waiting.find((entry) => entry['name'] === name)?.['description'];
    return place(page, { name, description: typeof description === 'string' ? description : '' });
  });
  shelf.prepend(...(await Promise.all(places)));
}

/** Adds what was released since the shelf was read, when that is over an hour ago. The page stays as it is when that fails. */
export async function refresh(page: Document, now: number = Date.now()): Promise<void> {
  await update(page, now).catch(() => undefined);
}
