# Contributing to Knit and Stitches

Thanks for helping. This guide covers setup, how the project is organised, and what a good pull request looks like. Everyone taking part follows the [code of conduct](CODE_OF_CONDUCT.md).

## Before you start

- **Bugs:** open an issue with the steps to reproduce, what you expected and what happened. Include the browser and screen size if it is a layout problem.
- **Features:** open an issue first to discuss the idea. Knit and Stitches stays small on purpose (see [Goals](docs/ARCHITECTURE.md#goals)), so a quick check saves you building something that will not be merged.
- **Small fixes** (typos, docs, an obvious bug): go straight to a pull request.

## Setup

You need Node 22.18 or newer (the plugin tests are TypeScript, run by Node's built-in type stripping) and Yarn.

```bash
yarn install
```

```bash
yarn dev
```

```bash
yarn typecheck
```

```bash
yarn test
```

`yarn dev` serves the example page and reloads when a section or component file changes. `yarn build` writes the library (bundle and `.d.ts` types) to `dist/`; `yarn build:example` writes the example page to `example/dist/`.

## Where things live

| Path | What |
|------|------|
| `src/knit.ts` | The library's vocabulary: `threadball`, `thread`, `tighten`, `loosen`, `block`, `knit`, `stitch`, `allowHosts` |
| `src/types.ts` | Its types (`Threads`, `Stitch`, `KnitFactory`, …) |
| `src/index.ts` | The package entry: what `knit-and-stitches` exports |
| `example/site.config.ts` | Title, theme and `stitches` (the sections on the page) |
| `example/src/sections/` | Page blocks (`<name>.html`, optional `<name>.ts`) |
| `example/src/components/` | HTML components used as `<x-name>`, and their `knit` scripts |
| `example/src/threadball.ts` | The example's shared state (threads) and their registered types |
| `example/src/components.css` | Component classes (`card`, `input`, `btn`, …) |
| `example/src/main.ts` | Start-up: plugins, allowed hosts, animations |
| `vite/sections-plugin.ts` | Build step that stitches sections and expands components, with tests next to it |
| `docs/` | Architecture doc and logo |

Read [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) before changing the plugin, the state model, the types or the htmx wiring.

## Conventions

- **Plain output first.** The built page must stay readable HTML, CSS and JS. Do not add a framework or a runtime templating library.
- **No new dependency for a few lines of code.** Use what is already installed (Tailwind, Alpine, htmx, GSAP, Iconify) or write the small piece yourself.
- **Use the knitting vocabulary.** Component state goes in `knit()`, shared state in a thread in `example/src/threadball.ts`, data loading in `stitch()`. No `x-data="{ … }"` in markup.
- **TypeScript, strict.** `yarn typecheck` must pass. Type data that crosses files (`CartLine`, `Post` in `example/src/types.ts`) instead of using `any`. Import paths: `.js` inside `src/` (its declarations are read by other projects), `.ts` elsewhere (Node and Vite run those files directly). Only erasable syntax: no `enum` or `namespace`.
- **Components:** one file per component in `example/src/components/`, starting with a comment that shows how to use it. Use `{{attrs}}` on the element that should receive extra attributes. Put reusable styling in `example/src/components.css`, not in long utility strings repeated across files.
- **Accessibility:** every input has a label (it may be `sr-only`), buttons have text or an `aria-label`, and animations respect reduced motion.
- **Fail loudly.** If something is misconfigured, throw a message that names the file or setting, rather than silently doing nothing.
- **Comments** explain why, not what.

## Tests

- Changes to `vite/sections-plugin.ts` need a test in `vite/sections-plugin.test.ts` (Node's built-in test runner, no extra packages).
- Changes to the library's types: check them against the example (`yarn typecheck`), including that mistakes still fail (a `// @ts-expect-error` line is a good way to pin that).
- For UI changes, check the page at a phone width (375px) and a desktop width (1440px), and say in the pull request that you did.
- `yarn build` and `yarn build:example` must succeed.

## Commits and pull requests

- Commit messages follow [Conventional Commits](https://www.conventionalcommits.org): `feat:`, `fix:`, `docs:`, `chore:`, `refactor:`, `test:`. Example: `feat: add x-select component`.
- Keep a pull request to one change. Split unrelated fixes into their own pull requests.
- In the description, say what changed and why, how you tested it, and include before and after screenshots for visual changes.
- Update the README or `docs/ARCHITECTURE.md` when you change how something is used or how it works.

## Releasing

1. Bump `version` in both `package.json` and `create/package.json` to the same value.
2. Run `yarn smoke`. It packs both packages, scaffolds a site outside the repo, installs from the tarballs, typechecks and builds it.
3. Publish the library first: `npm publish` at the root. The template's `^version` must already resolve on the registry.
4. Then publish the CLI: `cd create && npm publish`.
5. Tag `vX.Y.Z`.

## License

By contributing, you agree that your contributions are licensed under the project's [MIT License](LICENSE).
