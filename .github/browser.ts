// Every suppressed line is a mistake that the lint has to catch. When a rule stops working, its
// suppression has no effect, and that fails the lint. The lines without one must stay clean.

const prefix = 'umpty.github.io:';

export function mistakes(element: HTMLElement, text: string): void {
  // biome-ignore lint/plugin/browser: HTML from a string
  element.innerHTML = text;
  // biome-ignore lint/plugin/browser: HTML from a string
  element.innerHTML += text;
  // biome-ignore lint/plugin/browser: HTML from a string
  element.outerHTML = text;
  // biome-ignore lint/plugin/browser: HTML from a string
  element.insertAdjacentHTML('beforeend', text);
  // biome-ignore lint/plugin/browser: HTML from a string
  document.write(text);
  // biome-ignore lint/plugin/browser: HTML from a string
  document.writeln(text);
  // biome-ignore lint/plugin/browser: an inline event handler
  element.setAttribute('onclick', text);
  // biome-ignore lint/nursery/noImpliedEval: code from a string
  setTimeout('mistakes()', 0);
  // biome-ignore lint/nursery/noImpliedEval: code from a string
  setInterval('mistakes()', 0);
  // biome-ignore lint/plugin/browser: code from a string
  setTimeout(`mistakes(${text})`, 0);
  // biome-ignore lint/plugin/browser: the storage of every project
  localStorage.clear();
  // biome-ignore lint/plugin/browser: the storage of every project
  window.sessionStorage.clear();
  // biome-ignore lint/plugin/browser: a name without the project
  localStorage.setItem('settings', text);
  // biome-ignore lint/plugin/browser: a name without the project
  sessionStorage.getItem(`settings:${text}`);
  // biome-ignore lint/plugin/browser: a name without the project
  window.localStorage.removeItem('settings');
  // biome-ignore lint/plugin/browser: a name without the project
  indexedDB.open('settings');
  // biome-ignore lint/plugin/browser: a name without the project
  indexedDB.open('settings', 1);
  // biome-ignore lint/plugin/browser: a name without the project
  void caches.open('settings');
}

export function allowed(element: HTMLElement, text: string, settings: Map<string, string>): void {
  element.textContent = element.innerHTML;
  element.setAttribute('data-one', text);
  element.onclick = () => settings.clear();
  setTimeout(() => settings.clear(), 0);
  localStorage.setItem('umpty.github.io:settings', text);
  sessionStorage.getItem(`umpty.github.io:${text}`);
  localStorage.removeItem(text);
  localStorage.getItem(`${prefix}${text}`);
  localStorage.getItem(prefix + text);
  indexedDB.open('umpty.github.io:settings', 1);
  void caches.open('umpty.github.io:settings');
}
