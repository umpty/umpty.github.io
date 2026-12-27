<img src=".github/logo.svg" width="72" height="72" alt="">

# umpty.github.io

The site of umpty, with everything that is released and a line to ask for what is missing.

## Install and update

Open <https://umpty.org/>. A reload is the update.

## Usage

Type what is missing in the mouth of the face and choose Ask. That opens an issue here with the wish as its title.

The shelf below it shows every public repository of umpty that has a release and a mark of its own, the newest release first. It is read from GitHub every hour. The page itself asks nobody for anything, and works without scripts.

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
