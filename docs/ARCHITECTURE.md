# Knit and Stitches: how it is built

This document explains how the pieces fit and why they are shaped this way. For day-to-day usage (which attribute does what), see the [README](../README.md).

## Goals

1. **Plain output.** The built page (`example/dist/`) is ordinary HTML, CSS and JS a backend developer can read, edit and take over. No framework runtime, no virtual DOM, no templating language left in the output.
2. **One codebase, many microsites.** A new site is a copy of the example plus edits to `example/site.config.ts` and the section files.
3. **Small, replaceable parts.** Sections are page blocks, components are the pieces inside them, and each part lives in its own file.
4. **Fail loudly.** A typo in a section or component name stops the build with a message, instead of silently shipping a broken page; a typo in a thread name does not compile.

## Repository layout

| Path | What |
|------|------|
| `src/` | **The library** (`knit-and-stitches`): `knit.ts` (the vocabulary), `types.ts` (its types), `format.ts` (`money`), `index.ts` (the package entry) |
| `vite.config.ts`, `tsconfig.lib.json` | `yarn build`: bundles `src/index.ts` and writes its `.d.ts` files to `dist/` |
| `example/` | **The example page**: `index.html`, `site.config.ts`, `public/`, and `src/` with sections, components, styles, `threadball.ts` and `main.ts` |
| `example/vite.config.ts` | `yarn dev` / `yarn build:example`: Tailwind, the theme prefix, the sections plugin, and an alias from `knit-and-stitches` to `../src` |
| `vite/sections-plugin.ts` | The build step that stitches sections and expands components, with its tests |
| `tsconfig.vite.json` | `yarn build`: compiles the sections plugin to `dist/vite/`, the `knit-and-stitches/vite` export |
| `create/` | **`create-knit-and-stitches`**, the CLI behind `npm create knit-and-stitches`: `src/` (scaffold logic and entry), `scripts/build-template.ts`, `template-files/` |
| `tsconfig.json` | `yarn typecheck`: one strict check over all of the above |

The example imports the library by its package name, exactly as another site would; the alias (and `paths` in `tsconfig.json`) points that name at `src/`, so edits to the library show up in the page without a build.

`create/template/` is generated from `example/` when the CLI is packed (`yarn build` in `create/`), so the example and the scaffold cannot drift apart. Only the files in `create/template-files/` differ (`package.json`, `tsconfig.json`, `vite.config.ts`, `_gitignore`, `README.md`), and the template's `site.config.ts` imports the plugin from `knit-and-stitches/vite` instead of `../vite`.

## The two halves

The example page has a **build half** (Vite, run on your machine) and a **runtime half** (the browser).

![Build half and runtime half](diagrams/build-and-runtime.svg)

<sub>Source: [diagrams/build-and-runtime.mmd](diagrams/build-and-runtime.mmd)</sub>

## Build: stitching the page

`vite/sections-plugin.ts` runs on `example/index.html` (`transformIndexHtml`), in dev and in build.

1. **Stitch sections.** The `<!-- sections -->` marker is replaced with `example/src/sections/<name>.html` for each name in `site.config.ts` `stitches`, in order. Names are checked (`[\w-]+`), so they cannot point outside the folder. `{{uid}}` in a section becomes `<name>-1`, `<name>-2`, … per copy, so a section listed twice keeps its ids and modal names apart.
2. **Expand components.** Inside each section, every `<x-name …>` tag is replaced with `example/src/components/<name>.html`:
   - each attribute fills the matching `{{attr}}` in the component file (double, single or no quotes),
   - the children fill `{{slot}}`,
   - `{{attrs}}` receives every attribute the file does not name itself, so `@click`, `x-on:*`, `data-*` and `aria-*` pass through,
   - an attribute left out becomes empty, and a bare one (`required`) gives its own name,
   - an `id` left out becomes unique on the page (`x-<name>-1`, `x-<name>-2`, …) when the file uses `{{id}}`.

   Closing tags are matched by depth, so a component can contain another of the same name.

   Expansion repeats until no `<x-` is left, so components can nest and can use other components. Each component's own comments are dropped first (they are usage notes), and the output keeps the indentation of the tag it replaced so the built `index.html` stays readable.
3. **Site metadata.** `title`, `description`, `favicon` and the theme class on `<html>` come from `site.config.ts` (typed as `SiteConfig`, exported by the plugin).

Errors stop the build: an unknown section or component, an unclosed `<x-…>` tag, or a component that includes itself (more than 200 nested expansions).

**Why build-time components instead of Web Components or a framework?** They cost nothing at runtime and leave plain HTML in the built page. The trade-off: a component's markup is copied into every place it is used, and it cannot change shape after the page loads. Anything that changes at runtime is Alpine's job.

**Styles** come in two layers. `example/src/components.css` defines the component classes (`card`, `input`, `btn`, `modal-*`, …) in Tailwind's `components` layer, so a Tailwind utility in the markup always wins over them. The HTML components use those classes. To restyle every input, edit `.input` once.

## Runtime: boot order

`example/src/main.ts` runs once per page load, in this order:

![Boot order of main.ts](diagrams/boot-order.svg)

<sub>Source: [diagrams/boot-order.mmd](diagrams/boot-order.mmd)</sub>

- **Component scripts are always loaded** (Vite `import.meta.glob(..., { eager: true })`). They are small, and this means a component that htmx swaps in later already has its `knit` registered.
- **Section scripts are loaded only if their section is on the page.** A failing section script is logged and skipped, so the rest of the page still starts.
- `Alpine.start()` runs only after the threadball and every `knit` are registered, so no component starts before its state exists.

## The knitting vocabulary

`src/knit.ts` gives a microsite a few words instead of Alpine and htmx plumbing. Everything underneath is still plain Alpine and htmx, the copies the page hands to `use()`, so nothing stops you dropping down a level when you need to.

| Word | Built on |
|------|----------|
| `threadball({ ... })` | `Alpine.reactive` + `Alpine.data('threadball')`, mounted on `<body x-data="threadball">` |
| `thread(name)` | a read of the reactive threadball (tracked by Alpine, so readers update) |
| `tighten(name, value)` / `loosen(name)` | a write to the threadball; `loosen` restores a deep copy of the starting value |
| `block(value)` | marks a thread for `Alpine.persist` (`@alpinejs/persist`), saved under `threadball:<name>` in `localStorage` |
| `knit(name, state)` | `Alpine.data(name, state)` |
| `stitch({ get, params })` | `htmx.ajax` with `swap: 'none'`, plus htmx lifecycle events mapped to `status`, `data`, `error` |
| `allowHosts(...hosts)` | adds to the allowlist checked on `htmx:validateUrl` |

### State: one threadball, many knits

![State: threadball and knits](diagrams/state.svg)

<sub>Source: [diagrams/state.mmd](diagrams/state.mmd)</sub>

- **The threadball** (`example/src/threadball.ts`) holds only what more than one component needs: here the date range, the open modal, the selected post and the cart.
- **Each knit keeps its own state** under its own name (`modal`, `dropzone`, `posts`, `form`, `itemCard`, `cart`).
- **Lift state up when it is shared.** An `x-item-card` keeps its quantity to itself; "Add to cart" moves it into the `cart` thread, which `x-cart` and the other cards read.
- **Components talk through threads.** `tighten('modal', 'post')` in one component updates every component reading the `modal` thread, so one component "broadcasts" to others without knowing they exist. `thread`, `tighten` and `loosen` are importable in JS and also reachable from markup, because the threadball is the outermost Alpine scope.
- **Persistence is per thread.** `block()` in `threadball.ts` is the only switch: components keep calling `tighten`/`loosen` and never touch storage. The persist plugin is registered in `knit.js`, because `threadball()` runs as an import, before `main.ts`'s own code. An unreadable saved value is removed instead of breaking the page.
- **Fail loudly.** `thread`, `tighten` and `loosen` throw on a name the threadball does not declare, so a typo cannot silently create a stray local value. Getters (like `dateRangeLabel`) can be read but not tightened.

Rules of thumb:

- Used by one component → its own `knit`.
- Read or written by two or more → a thread in `example/src/threadball.ts`.
- Never write `x-data="{ … }"`; add a named `knit` instead.
- Avoid giving a knit property the same name as a thread: inside that component, Alpine's scope would show the knit's value.

### Loading data: stitch

htmx makes the request; the knit holds and renders the result. `x-posts` (`example/src/components/posts.{html,ts}`) is the reference example.

![stitch request lifecycle in x-posts](diagrams/htmx-alpine.svg)

<sub>Source: [diagrams/htmx-alpine.mmd](diagrams/htmx-alpine.mmd)</sub>

Design choices:

- **The knit starts the request** (`pull()`, called from `init()`), not page load, so the state listeners are always attached before the request starts.
- **`htmx.ajax` with `swap: 'none'`** because the API returns JSON; no `hx-*` attributes are needed in the markup. For an endpoint that returns HTML, use plain htmx attributes instead; Alpine initialises any `x-data` in the swapped HTML automatically.
- **Listeners check `e.target === el`**, so htmx requests from nested elements do not change this component's state.
- **Errors become state.** HTTP errors, network errors, timeouts and blocked hosts all set `status = 'error'` with a readable `error`; the promise `htmx.ajax` returns is caught so nothing goes unhandled.
- **Markup rendered by Alpine** (`x-for`, `x-if`) that contains `hx-*` attributes needs `x-htmx` on that element, because htmx only processes HTML it swapped itself.

**Security.** htmx 2 allows same-origin requests only. `knit.js` turns that off and keeps an allowlist instead: the page's own host plus whatever `allowHosts()` adds (`example/src/main.ts` allows JSONPlaceholder). A request to any other host is cancelled before it is sent and `stitch` reports which host to allow. This setup lives in the library, not the page (`use()` applies it when it is given htmx), so the runtime behaves the same on any page. A small shim stops htmx from asking cross-origin responses for its `HX-*` headers, which otherwise logs a "Refused to get unsafe header" error per header.

## Animations

- **Scroll-in:** `data-anim="<preset>"` with optional duration, delay and stagger. GSAP ScrollTrigger runs it once per element. Presets are one line each in `example/src/main.ts`.
- **Hover and press:** the `hover-lift` and `press` Tailwind utilities in `example/src/style.css`.
- Both are skipped or flattened for visitors who prefer reduced motion.

## Extending

| To add | Do this |
|--------|---------|
| A section | `example/src/sections/<name>.html` with `data-section="<name>"`, add it to `stitches` in `example/site.config.ts`. Optional `<name>.ts` calling `knit('<name>', …)`. |
| A component | `example/src/components/<name>.html`, used as `<x-name>`. Put `{{attrs}}` where extra attributes should go. |
| Component state | `x-data="<name>"` on the component root and `example/src/components/<name>.ts` calling `knit('<name>', …)`. |
| Shared state | A thread in `example/src/threadball.ts` (its type follows automatically through `Threads`). |
| An API | Call `allowHosts('<host>')` in `example/src/main.ts`, then spread `stitch<Data>({ get })` into a knit (see `posts.ts`). |
| A style for every instance | A class in `example/src/components.css`. |
| A word in the vocabulary | A function in `src/knit.ts`, its types in `src/types.ts`, exported from `src/index.ts`. |

## Known limits

- Section and component names: letters, digits, `-` and `_`.
- A section listed twice repeats any fixed id written in it: use `{{uid}}` for ids and names that must differ per copy.
- Generated ids (`x-input-1`) depend on the order of tags on the page; pass `id` when other code needs a stable one.
- Build-time components cannot change shape after load; use Alpine for that.

## Types

The library is written in TypeScript (strict) and ships its own declarations (`dist/*.d.ts`, from `tsconfig.lib.json`).

- **Threads are a registry.** `Threads` (in `src/types.ts`) is an empty interface that each site fills in by declaration merging, from the type of the object it passes to `threadball()` (see `example/src/threadball.ts`). `thread`, `tighten` and `loosen` take their names and value types from it. Getter threads come out `readonly`, and `SettableThreadName` leaves those (and functions) out, so tightening a getter does not compile. While `Threads` is empty, names are `string` and values `unknown`, so plain JavaScript and the script-tag build still work.
- **`block<T>()` is typed as returning `T`.** At runtime it returns a marker that `threadball()` unwraps, but getters in the same object read the thread after unwrapping, so typing it as the real value keeps `this.cart.reduce(…)` correct.
- **`knit()` passes Alpine's own component type through** (`KnitFactory`), so `this` inside methods is the state plus Alpine's magics (`$el`, `$refs`, `$dispatch`…), and `x-data="name(arg)"` arguments are typed.
- **`stitch<Data, Self>()`**: `Data` types `data` (it is not checked at runtime: it is what you promise the URL returns); `Self` types `this` inside `params()`.
- **Type-only checks, runtime guards.** The runtime still throws on an unknown thread name, because markup expressions and plain JavaScript are not type-checked.

The plugin and its tests are TypeScript too. Node 22.18+ runs them directly by stripping the types, so `tsconfig.json` allows only erasable syntax (no enums or namespaces) and `.ts` import paths; the library uses `.js` import paths instead, because its declarations are read by other projects.

## The bundled library

`yarn build` runs Vite in library mode on `src/index.ts` (`vite.config.ts`, without the example's plugins), writing an ES module and a script-tag (IIFE) build exposing `window.Knit` to `dist/`, unminified like the page; then `tsc -p tsconfig.lib.json` adds the `.d.ts` files. Alpine, htmx and the persist plugin are not bundled and not imported: the page hands them over with `use({ Alpine, htmx, persist })` (types only come from `alpinejs`), so it picks the copy and the version, and `htmx` and `persist` are optional. `use()` also sets `window.Alpine` if the page has none. `threadball()` and `knit()` calls that run before `use()` are held and applied by it, because bundlers do not keep the written import order (Vite puts eager glob imports first). `package.json` points `exports` at `dist/knit.js` and `dist/index.d.ts`.

## Editing the diagrams

The diagrams are SVG files rendered from the Mermaid sources next to them (`docs/diagrams/*.mmd`), so they show in any Markdown viewer. After editing a source, render it again:

```bash
npx -p @mermaid-js/mermaid-cli mmdc -c docs/diagrams/mermaid.json -b white -i docs/diagrams/state.mmd -o docs/diagrams/state.svg
```

`mermaid.json` turns off HTML labels, so the SVG holds plain text and still displays when used as an image.
