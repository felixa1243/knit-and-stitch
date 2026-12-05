# Knit and Stitches: how it is built

This document explains how the pieces fit and why they are shaped this way. For day-to-day usage (which attribute does what), see the [README](../README.md).

## Goals

1. **Plain output.** `dist/` is ordinary HTML, CSS and JS a backend developer can read, edit and take over. No framework runtime, no virtual DOM, no templating language left in the output.
2. **One codebase, many microsites.** A new site is a copy of the repo plus edits to `site.config.js` and the section files.
3. **Small, replaceable parts.** Sections are page blocks, components are the pieces inside them, and each part lives in its own file.
4. **Fail loudly.** A typo in a section or component name stops the build with a message, instead of silently shipping a broken page.

## The two halves

The project has a **build half** (Vite, run on your machine) and a **runtime half** (the browser).

![Build half and runtime half](diagrams/build-and-runtime.svg)

<sub>Source: [diagrams/build-and-runtime.mmd](diagrams/build-and-runtime.mmd)</sub>

## Build: stitching the page

`vite/sections-plugin.js` runs on `index.html` (`transformIndexHtml`), in dev and in build.

1. **Stitch sections.** The `<!-- sections -->` marker is replaced with `src/sections/<name>.html` for each name in `site.config.js` `stitches`, in order. Names are checked (`[\w-]+`), so they cannot point outside the folder. `{{uid}}` in a section becomes `<name>-1`, `<name>-2`, … per copy, so a section listed twice keeps its ids and modal names apart.
2. **Expand components.** Inside each section, every `<x-name …>` tag is replaced with `src/components/<name>.html`:
   - each attribute fills the matching `{{attr}}` in the component file (double, single or no quotes),
   - the children fill `{{slot}}`,
   - `{{attrs}}` receives every attribute the file does not name itself, so `@click`, `x-on:*`, `data-*` and `aria-*` pass through,
   - an attribute left out becomes empty, and a bare one (`required`) gives its own name,
   - an `id` left out becomes unique on the page (`x-<name>-1`, `x-<name>-2`, …) when the file uses `{{id}}`.

   Closing tags are matched by depth, so a component can contain another of the same name.

   Expansion repeats until no `<x-` is left, so components can nest and can use other components. Each component's own comments are dropped first (they are usage notes), and the output keeps the indentation of the tag it replaced so `dist/index.html` stays readable.
3. **Site metadata.** `title`, `description`, `favicon` and the theme class on `<html>` come from `site.config.js`.

Errors stop the build: an unknown section or component, an unclosed `<x-…>` tag, or a component that includes itself (more than 200 nested expansions).

**Why build-time components instead of Web Components or a framework?** They cost nothing at runtime and leave plain HTML in `dist/`. The trade-off: a component's markup is copied into every place it is used, and it cannot change shape after the page loads. Anything that changes at runtime is Alpine's job.

**Styles** come in two layers. `src/components.css` defines the component classes (`card`, `input`, `btn`, `modal-*`, …) in Tailwind's `components` layer, so a Tailwind utility in the markup always wins over them. The HTML components use those classes. To restyle every input, edit `.input` once.

## Runtime: boot order

`src/main.js` runs once per page load, in this order:

![Boot order of main.js](diagrams/boot-order.svg)

<sub>Source: [diagrams/boot-order.mmd](diagrams/boot-order.mmd)</sub>

- **Component scripts are always loaded** (Vite `import.meta.glob(..., { eager: true })`). They are small, and this means a component that htmx swaps in later already has its `knit` registered.
- **Section scripts are loaded only if their section is on the page.** A failing section script is logged and skipped, so the rest of the page still starts.
- `Alpine.start()` runs only after the threadball and every `knit` are registered, so no component starts before its state exists.

## The knitting vocabulary

`src/knit.js` (about 70 lines) gives a microsite a few words instead of Alpine and htmx plumbing. Everything underneath is still plain Alpine and htmx, so nothing stops you dropping down a level when you need to.

| Word | Built on |
|------|----------|
| `threadball({ ... })` | `Alpine.reactive` + `Alpine.data('threadball')`, mounted on `<body x-data="threadball">` |
| `thread(name)` | a read of the reactive threadball (tracked by Alpine, so readers update) |
| `tighten(name, value)` / `loosen(name)` | a write to the threadball; `loosen` restores a deep copy of the starting value |
| `block(value)` | marks a thread for `Alpine.persist` (`@alpinejs/persist`), saved under `threadball:<name>` in `localStorage` |
| `knit(name, state)` | `Alpine.data(name, state)` |
| `stitch({ get, params })` | `htmx.ajax` with `swap: 'none'`, plus htmx lifecycle events mapped to `status`, `data`, `error` |

### State: one threadball, many knits

![State: threadball and knits](diagrams/state.svg)

<sub>Source: [diagrams/state.mmd](diagrams/state.mmd)</sub>

- **The threadball** (`src/threadball.js`) holds only what more than one component needs: here the date range, the open modal, the selected post and the cart.
- **Each knit keeps its own state** under its own name (`modal`, `dropzone`, `posts`, `form`, `itemCard`, `cart`).
- **Lift state up when it is shared.** An `x-item-card` keeps its quantity to itself; "Add to cart" moves it into the `cart` thread, which `x-cart` and the other cards read.
- **Components talk through threads.** `tighten('modal', 'post')` in one component updates every component reading the `modal` thread, so one component "broadcasts" to others without knowing they exist. `thread`, `tighten` and `loosen` are importable in JS and also reachable from markup, because the threadball is the outermost Alpine scope.
- **Persistence is per thread.** `block()` in `src/threadball.js` is the only switch: components keep calling `tighten`/`loosen` and never touch storage. The persist plugin is registered in `knit.js`, because `threadball()` runs as an import, before `main.js`'s own code. An unreadable saved value is removed instead of breaking the page.
- **Fail loudly.** `thread`, `tighten` and `loosen` throw on a name the threadball does not declare, so a typo cannot silently create a stray local value. Getters (like `dateRangeLabel`) can be read but not tightened.

Rules of thumb:

- Used by one component → its own `knit`.
- Read or written by two or more → a thread in `src/threadball.js`.
- Never write `x-data="{ … }"`; add a named `knit` instead.
- Avoid giving a knit property the same name as a thread: inside that component, Alpine's scope would show the knit's value.

### Loading data: stitch

htmx makes the request; the knit holds and renders the result. `x-posts` (`src/components/posts.{html,js}`) is the reference example.

![stitch request lifecycle in x-posts](diagrams/htmx-alpine.svg)

<sub>Source: [diagrams/htmx-alpine.mmd](diagrams/htmx-alpine.mmd)</sub>

Design choices:

- **The knit starts the request** (`pull()`, called from `init()`), not page load, so the state listeners are always attached before the request starts.
- **`htmx.ajax` with `swap: 'none'`** because the API returns JSON; no `hx-*` attributes are needed in the markup. For an endpoint that returns HTML, use plain htmx attributes instead; Alpine initialises any `x-data` in the swapped HTML automatically.
- **Listeners check `e.target === el`**, so htmx requests from nested elements do not change this component's state.
- **Errors become state.** HTTP errors, network errors, timeouts and blocked hosts all set `status = 'error'` with a readable `error`; the promise `htmx.ajax` returns is caught so nothing goes unhandled.
- **Markup rendered by Alpine** (`x-for`, `x-if`) that contains `hx-*` attributes needs `x-htmx` on that element, because htmx only processes HTML it swapped itself.

**Security.** htmx 2 allows same-origin requests only. This project turns that off and keeps an allowlist instead (`htmxHosts` in `src/main.js`); a request to any other host is cancelled before it is sent and `stitch` reports which host to add. A small shim stops htmx from asking cross-origin responses for its `HX-*` headers, which otherwise logs a "Refused to get unsafe header" error per header.

## Animations

- **Scroll-in:** `data-anim="<preset>"` with optional duration, delay and stagger. GSAP ScrollTrigger runs it once per element. Presets are one line each in `src/main.js`.
- **Hover and press:** the `hover-lift` and `press` Tailwind utilities in `src/style.css`.
- Both are skipped or flattened for visitors who prefer reduced motion.

## Extending

| To add | Do this |
|--------|---------|
| A section | `src/sections/<name>.html` with `data-section="<name>"`, add it to `stitches` in `site.config.js`. Optional `<name>.js` calling `knit('<name>', …)`. |
| A component | `src/components/<name>.html`, used as `<x-name>`. Put `{{attrs}}` where extra attributes should go. |
| Component state | `x-data="<name>"` on the component root and `src/components/<name>.js` calling `knit('<name>', …)`. |
| Shared state | A thread in `src/threadball.js`. |
| An API | Add its host to `htmxHosts`, then spread `stitch({ get })` into a knit (see `posts.js`). |
| A style for every instance | A class in `src/components.css`. |

## Known limits

- Section and component names: letters, digits, `-` and `_`.
- A section listed twice repeats any fixed id written in it: use `{{uid}}` for ids and names that must differ per copy.
- Generated ids (`x-input-1`) depend on the order of tags on the page; pass `id` when other code needs a stable one.
- Build-time components cannot change shape after load; use Alpine for that.

## Editing the diagrams

The diagrams are SVG files rendered from the Mermaid sources next to them (`docs/diagrams/*.mmd`), so they show in any Markdown viewer. After editing a source, render it again:

```bash
npx -p @mermaid-js/mermaid-cli mmdc -c docs/diagrams/mermaid.json -b white -i docs/diagrams/state.mmd -o docs/diagrams/state.svg
```

`mermaid.json` turns off HTML labels, so the SVG holds plain text and still displays when used as an image.
