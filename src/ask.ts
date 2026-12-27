const patience = 20_000;

async function send(form: HTMLFormElement): Promise<boolean> {
  try {
    const response = await fetch(form.action, {
      method: 'POST',
      body: new FormData(form),
      headers: { accept: 'application/json' },
      signal: AbortSignal.timeout(patience),
    });
    return response.ok;
  } catch {
    return false;
  }
}

function find<T extends Element>(page: Document, selector: string, type: new () => T): T {
  const element = page.querySelector(selector);
  if (!(element instanceof type)) {
    throw new Error(`the page has no ${selector}`);
  }
  return element;
}

/** Asks for a mail address after the wish. A form that leads to an issue has no such field and stays as it is. */
export function listen(page: Document): void {
  const form = find(page, '#ask', HTMLFormElement);
  const wish = find(page, '#wish', HTMLInputElement);
  find(page, '#free', HTMLAnchorElement).addEventListener('click', (event) => {
    event.preventDefault();
    wish.scrollIntoView({ block: 'center' });
    (wish.hidden ? form.querySelector<HTMLElement>('input:not([hidden]), #thanks') : wish)?.focus({
      preventScroll: true,
    });
  });
  if (form.method !== 'post') {
    return;
  }

  const email = find(page, '#email', HTMLInputElement);
  const button = find(page, '#ask button', HTMLButtonElement);
  const thanks = find(page, '#thanks', HTMLParagraphElement);
  const state = find(page, '#state', HTMLParagraphElement);
  const motto = state.textContent;
  const once = page.createElement('input');
  once.type = 'hidden';
  once.name = '_once';
  once.value = Array.from(crypto.getRandomValues(new Uint32Array(4)), String).join('-');
  form.append(once);

  function askForMail(): void {
    wish.hidden = true;
    email.hidden = false;
    email.disabled = false;
    button.textContent = 'Send';
    email.focus();
  }

  async function finish(): Promise<void> {
    form.ariaBusy = 'true';
    state.textContent = motto;
    const sent = await send(form);
    form.ariaBusy = null;
    if (!sent) {
      state.textContent = 'Not sent';
      button.textContent = 'Again';
      return;
    }
    email.hidden = true;
    button.hidden = true;
    thanks.hidden = false;
    thanks.focus();
  }

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    if (email.hidden) {
      askForMail();
    } else if (form.ariaBusy === null) {
      void finish();
    }
  });
}
