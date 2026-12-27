<img src=".github/logo.svg" width="72" height="72" alt="">

# umpty.github.io

The site of umpty, with everything that is released and a line to ask for what is missing.

## Install and update

Open <https://umpty.org/>. A reload is the update.

## Usage

Type what is missing in the mouth of the face and choose Ask. That opens an issue here with the wish as its title.

The shelf below it shows every public repository of umpty that has a release and a mark of its own, the newest release first. A workflow reads it from GitHub and builds it into the page, which works without scripts.

GitHub often starts that workflow hours late. So when the list in the page is older than an hour, the browser of the visitor asks GitHub which releases were merged since: one request to `api.github.com`, at most once an hour. Only for a program that is new in the answer, it also asks `raw.githubusercontent.com` whether the release is really there, and gets its mark. GitHub then sees the network address of the visitor. What was found stays in the storage of the browser. When GitHub does not answer, the page stays as it was built. Nobody else is asked for anything.

## Configuration

`src/service.ts` holds the address of the form that receives the wishes, one of [formbox](https://github.com/umpty/formbox). As long as it is empty, wishes become issues. With an address, the page asks for a mail address after the wish and sends both there.

## Development

```sh
make setup
make dev
make check
```

`make shelf` reads the shelf from GitHub again. Vite builds the site. See [CONTRIBUTING.md](CONTRIBUTING.md).

## License

[MIT](LICENSE)
