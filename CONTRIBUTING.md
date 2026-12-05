# Contributing to Knit and Stitches

Thanks for helping. This guide covers setup, how the project is organised, and what a good pull request looks like. Everyone taking part follows the [code of conduct](CODE_OF_CONDUCT.md).

## Before you start

- **Bugs:** open an issue with the steps to reproduce, what you expected and what happened. Include the browser and screen size if it is a layout problem.
- **Features:** open an issue first to discuss the idea. Knit and Stitches stays small on purpose (see [Goals](docs/ARCHITECTURE.md#goals)), so a quick check saves you building something that will not be merged.
- **Small fixes** (typos, docs, an obvious bug): go straight to a pull request.

## Setup

You need Node 22 or newer (the test script uses `node --test` globs) and Yarn.

```bash
yarn install
```

```bash
yarn dev
```

```bash
yarn test
```

`yarn dev` starts the dev server and reloads when a section or component file changes. `yarn build` writes the site to `dist/`.

## Where things live

| Path | What |
|------|------|
| `site.config.js` | Title, theme and `stitches` (the sections on the page) |
| `src/sections/` | Page blocks (`<name>.html`, optional `<name>.js`) |
| `src/components/` | HTML components used as `<x-name>`, and their `knit` scripts |
| `src/knit.js` | The vocabulary: `threadball`, `thread`, `tighten`, `loosen`, `knit`, `stitch` |
| `src/threadball.js` | Shared state (threads) |
| `src/components.css` | Component classes (`card`, `input`, `btn`, …) |
| `src/main.js` | Start-up: htmx setup, Alpine registration, animations |
| `vite/sections-plugin.js` | Build step that stitches sections and expands components, with tests next to it |
| `docs/` | Architecture doc and logo |

Read [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) before changing the plugin, the state model or the htmx wiring.

## Conventions

- **Plain output first.** `dist/` must stay readable HTML, CSS and JS. Do not add a framework or a runtime templating library.
- **No new dependency for a few lines of code.** Use what is already installed (Tailwind, Alpine, htmx, GSAP, Iconify) or write the small piece yourself.
- **Use the knitting vocabulary.** Component state goes in `knit()`, shared state in a thread in `src/threadball.js`, data loading in `stitch()`. No `x-data="{ … }"` in markup.
- **Components:** one file per component in `src/components/`, starting with a comment that shows how to use it. Use `{{attrs}}` on the element that should receive extra attributes. Put reusable styling in `src/components.css`, not in long utility strings repeated across files.
- **Accessibility:** every input has a label (it may be `sr-only`), buttons have text or an `aria-label`, and animations respect reduced motion.
- **Fail loudly.** If something is misconfigured, throw a message that names the file or setting, rather than silently doing nothing.
- **Comments** explain why, not what.

## Tests

- Changes to `vite/sections-plugin.js` need a test in `vite/sections-plugin.test.js` (Node's built-in test runner, no extra packages).
- For UI changes, check the page at a phone width (375px) and a desktop width (1440px), and say in the pull request that you did.
- `yarn build` must succeed.

## Commits and pull requests

- Commit messages follow [Conventional Commits](https://www.conventionalcommits.org): `feat:`, `fix:`, `docs:`, `chore:`, `refactor:`, `test:`. Example: `feat: add x-select component`.
- Keep a pull request to one change. Split unrelated fixes into their own pull requests.
- In the description, say what changed and why, how you tested it, and include before and after screenshots for visual changes.
- Update the README or `docs/ARCHITECTURE.md` when you change how something is used or how it works.

## License

By contributing, you agree that your contributions are licensed under the project's [MIT License](LICENSE).
