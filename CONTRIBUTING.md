# Contributing

This project follows the [umpty handbook](https://github.com/umpty/handbook). Read `process.md` there before the first change.

```sh
make check
```

runs the lint, tests and audit of CI. `make fmt` formats, `make dev` serves the site and reloads it on every change. A change is ready when `make check` passes.

## Requirements

- Node 26
- make and jq
- `make setup` installs the rest, with Chromium, Firefox and WebKit in the cache of Playwright. On Linux the browsers also need system libraries: `sudo npx playwright install-deps`

## The shelf

`shelf/` holds the names, descriptions and marks that were on GitHub when somebody last ran `make shelf`. The tests and `make dev` use it as it is. `.github/workflows/pages.yml` reads it again before it publishes, every hour and after every merge, and changes nothing in the repository. When GitHub does not answer, or answers with something that the shelf cannot show, nothing is published and the site stays as it was. `canary` is left out by name, because it only proves that installing works.

A release in another repository cannot start a workflow here without a token that is stored there. That is why the shelf is read every hour, when GitHub starts the workflow in time.

`src/refresh.ts` fills the gap in the browser. The API has no single request that tells which repositories have a release, so it searches for merged pull requests titled `Release vX.Y.Z`, as the handbook has them. That title is only a plan: a program counts as released when its branch `release` exists, which the release workflow makes at the end. Descriptions come from `waiting.json`, which the build writes with every repository that has no release yet. A program that is newer than that file has no description until the next build. A mark that does not load is replaced by the face of umpty.

## The form

`src/service.ts` is the only place with the address. The build writes it into the form and into the Content Security Policy. `make test` builds the site both ways, in `dist-issue` and `dist-service`, and tests both. The form of formbox has to name `https://umpty.org` as its site, or it refuses to let the page read the answer.

## Deviations

- The name of the repository has dots, because GitHub Pages asks for this one, and the scripts of the handbook refuse them. So it was made by hand from `template-web`, there is no `.github/template`, and the nightly sync passes it by. Changes of the template are copied by hand.
- `BUDGET` is 60: a page that is only read has to be small.
- `.github/workflows/ci.yml` and `pages.yml` publish the site with a fresh shelf instead of the files that `check` built.
- `vite.config.ts` fills in the shelf and the form. `test/e2e/site.ts` can serve either build and answer for the service.
- `src/tokens.css` has only the roles that this page uses. The yellow part looks the same in light and dark.
- There are no releases. The site is published at every merge.
