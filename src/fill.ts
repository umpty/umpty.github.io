export type Entry = { readonly name: string; readonly description: string };

/** What was on GitHub when the shelf was read. */
export type Shelf = {
  readonly at: string;
  readonly shelf: readonly Entry[];
};

const owner = 'https://github.com/umpty';
const issues = `${owner}/umpty.github.io/issues/new`;

const byIssue = {
  ask_action: issues,
  ask_method: 'get',
  ask_name: 'title',
  ask_policy: 'https://github.com',
  ask_connect: '',
  ask_fields: '<input type="hidden" name="template" value="wish.yml">',
  ask_button: 'Ask <small>on GitHub</small>',
};

function byService(address: string): typeof byIssue {
  const { href, origin } = new URL(address);
  return {
    ask_action: escaped(href),
    ask_method: 'post',
    ask_name: 'wish',
    ask_policy: origin,
    ask_connect: ` ${origin}`,
    ask_fields: `<input id="email" name="email" type="email" aria-label="Mail for an answer? Optional" placeholder="Mail for an answer?" maxlength="254" autocomplete="email" enterkeyhint="send" hidden disabled>
        <input name="_website" type="text" aria-label="Leave empty" autocomplete="off" tabindex="-1" hidden>
        <p id="thanks" tabindex="-1" hidden>Thank you</p>`,
    ask_button: 'Ask',
  };
}

function escaped(text: string): string {
  return text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

function place({ name, description }: Entry): string {
  return `<li>
          <a href="${owner}/${escaped(name)}">
            <img src="./shelf/${escaped(name)}.svg" width="200" height="200" alt="" loading="lazy">
            <b>${escaped(name)}</b>
            <span>${escaped(description)}</span>
          </a>
        </li>`;
}

/** Puts the shelf and the address of the form into the page. */
export function fill(page: string, { at, shelf }: Shelf, service: string): string {
  const values: Readonly<Record<string, string>> = {
    ...(service === '' ? byIssue : byService(service)),
    shelf_at: escaped(at),
    shelf: shelf.map(place).join('\n        '),
  };
  return page.replace(/%([a-z_]+)%/g, (_, name: string) => {
    const value = values[name];
    if (value === undefined) {
      throw new Error(`the page asks for ${name}, which nothing fills`);
    }
    return value;
  });
}
