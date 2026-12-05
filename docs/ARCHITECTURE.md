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

1. **Stitch sections.** The `<!-- sections -->` marker is replaced with `src/sections/<name>.html` for each name in `site.config.js` `sections`, in order. Names are checked (`[\w-]+`), so they cannot point outside the folder.
2. **Expand components.** Inside each section, every `<x-name …>` tag is replaced with `src/components/<name>.html`:
   - each attribute fills the matching `{{attr}}` in the component file (double, single or no quotes),
   - the children fill `{{slot}}`,
   - `{{attrs}}` receives every attribute the file does not name itself, so `@click`, `x-on:*`, `data-*` and `aria-*` pass through,
   - an attribute left out becomes empty, and a bare one (`required`) gives its own name.

   Expansion repeats until no `<x-` is left, so components can nest and can use other components. Each component's own comments are dropped first (they are usage notes), and the output keeps the indentation of the tag it replaced so `dist/index.html` stays readable.
3. **Site metadata.** `title`, `description`, `favicon` and the theme class on `<html>` come from `site.config.js`.

Errors stop the build: an unknown section or component, an unclosed `<x-…>` tag, or a component that includes itself (more than 200 nested expansions).

**Why build-time components instead of Web Components or a framework?** They cost nothing at runtime and leave plain HTML in `dist/`. The trade-off: a component's markup is copied into every place it is used, and it cannot change shape after the page loads. Anything that changes at runtime is Alpine's job.

**Styles** come in two layers. `src/components.css` defines the component classes (`card`, `input`, `btn`, `modal-*`, …) in Tailwind's `components` layer, so a Tailwind utility in the markup always wins over them. The HTML components use those classes. To restyle every input, edit `.input` once.

## Runtime: boot order

`src/main.js` runs once per page load, in this order:

![Boot order of main.js](diagrams/boot-order.svg)

<sub>Source: [diagrams/boot-order.mmd](diagrams/boot-order.mmd)</sub>

- **Component scripts are always loaded** (Vite `import.meta.glob(..., { eager: true })`). They are small, and this means a component that htmx swaps in later already has its `Alpine.data` registered.
- **Section scripts are loaded only if their section is on the page.** A failing section script is logged and skipped, so the rest of the page still starts.
- `Alpine.start()` runs only after every `Alpine.data` is registered, so no component starts before its data exists.

## State: one root, named components

All Alpine state is registered with `Alpine.data`. Markup only names it (`x-data="posts"`); it never carries an inline object.

![State: root and named components](diagrams/state.svg)

<sub>Source: [diagrams/state.mmd](diagrams/state.mmd)</sub>

- **`root`** (`src/root.js`) sits on `<body>`. It holds only what more than one component needs.
- **Each component keeps its own state** under its own name (`modal`, `dropzone`, `posts`, `form`).
- **Passing state goes through root.** Alpine merges scopes from the element up to `<body>`, so inside any component `this.openModal('agreement')` or `this.selectedPost = post` reaches root. Setting a root value updates every component that reads it, which is how one component "broadcasts" to others without knowing they exist.

Rules of thumb:

- Used by one component → its own `Alpine.data`.
- Read or written by two or more → `root`.
- Never write `x-data="{ … }"`; add a named `Alpine.data` instead.
- Watch for name clashes: a component property with the same name as a root property hides the root one inside that component.

## htmx and Alpine together

htmx makes requests; Alpine holds and renders state. `x-posts` (`src/components/posts.{html,js}`) is the reference example.

![htmx and Alpine request lifecycle in x-posts](diagrams/htmx-alpine.svg)

<sub>Source: [diagrams/htmx-alpine.mmd](diagrams/htmx-alpine.mmd)</sub>

Design choices:

- **Alpine starts the request** with a custom `hx-trigger` (`posts:load`) instead of `load`. With `load`, htmx could fire before Alpine has attached its listeners, and the loading state would be missed.
- **`hx-swap="none"`** because the API returns JSON. For an endpoint that returns HTML, drop it and let htmx swap; Alpine initialises any `x-data` in the swapped HTML automatically.
- **Listeners check `e.target === this.$el`**, so htmx requests from nested elements do not change this component's state.
- **Markup rendered by Alpine** (`x-for`, `x-if`) that contains `hx-*` attributes needs `x-htmx` on that element, because htmx only processes HTML it swapped itself.

**Security.** htmx 2 allows same-origin requests only. This project turns that off and keeps an allowlist instead (`htmxHosts` in `src/main.js`); a request to any other host is cancelled before it is sent. A small shim stops htmx from asking cross-origin responses for its `HX-*` headers, which otherwise logs a "Refused to get unsafe header" error per header.

## Animations

- **Scroll-in:** `data-anim="<preset>"` with optional duration, delay and stagger. GSAP ScrollTrigger runs it once per element. Presets are one line each in `src/main.js`.
- **Hover and press:** the `hover-lift` and `press` Tailwind utilities in `src/style.css`.
- Both are skipped or flattened for visitors who prefer reduced motion.

## Extending

| To add | Do this |
|--------|---------|
| A section | `src/sections/<name>.html` with `data-section="<name>"`, add it to `site.config.js`. Optional `<name>.js` exporting `init(root, Alpine)`. |
| A component | `src/components/<name>.html`, used as `<x-name>`. Put `{{attrs}}` where extra attributes should go. |
| Component state | `x-data="<name>"` on the component root and `src/components/<name>.js` exporting `default (Alpine) => Alpine.data('<name>', …)`. |
| Shared state | A property or method in `src/root.js`. |
| An API | Add its host to `htmxHosts`, then copy the `posts` pattern. |
| A style for every instance | A class in `src/components.css`. |

## Known limits

- Section and component names: letters, digits, `-` and `_`.
- The `form` section cannot be listed twice (it uses fixed element ids).
- Each `x-dropzone` needs a unique `id` (its label finds its input by id).
- A component cannot contain another instance of itself between its own tags (`<x-card><x-card>…</x-card></x-card>`): the first closing tag ends the outer one and the build fails with "not closed". Different components nest freely.
- Build-time components cannot change shape after load; use Alpine for that.

## Editing the diagrams

The diagrams are SVG files rendered from the Mermaid sources next to them (`docs/diagrams/*.mmd`), so they show in any Markdown viewer. After editing a source, render it again:

```bash
npx -p @mermaid-js/mermaid-cli mmdc -c docs/diagrams/mermaid.json -b white -i docs/diagrams/state.mmd -o docs/diagrams/state.svg
```

`mermaid.json` turns off HTML labels, so the SVG holds plain text and still displays when used as an image.
