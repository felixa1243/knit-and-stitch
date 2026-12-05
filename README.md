<p align="center">
  <img src="docs/logo-wordmark.svg" alt="Knit and Stitches" width="420" />
</p>

<p align="center"><strong>Stitch landing pages together from plain HTML pieces.</strong></p>

# Knit and Stitches

Knit and Stitches is a microsite boilerplate. You knit small **components** (inputs, buttons, modals) into **sections**, and stitch sections into a single landing page. You pick the sections, their order and the theme in `site.config.js`; only the enabled sections end up in the built page. Output is unminified so it can be handed to a backend developer.

**Docs:** [How it is built](docs/ARCHITECTURE.md) · [Contributing](CONTRIBUTING.md) · [Code of conduct](CODE_OF_CONDUCT.md) · [License](LICENSE)

## The problem this solves

**Primary problem:** use Node libraries (Tailwind, Alpine (+ focus and persist), htmx, GSAP, Iconify) on plain, vanilla HTML without the overhead of a framework. No React/Vue/Astro, no templating engine, no runtime dependency beyond the libraries themselves. Vite only bundles; the output is ordinary HTML, CSS and JS that a backend developer can read and take over.

**What it gives you**

- **One page, many variants.** Sections live in their own files and are switched on, off and reordered from `site.config.js`. A new microsite is a copy of the repo plus a config edit, not a rewrite.
- **HTML components without a framework.** `<x-input>`, `<x-button>`, `<x-modal>` and friends are plain HTML files expanded at build time, so `dist/` holds ordinary markup.
- **Only what is enabled ships.** Disabled sections are absent from the built HTML, and their JavaScript is never loaded. Stitching and component expansion are one small local Vite plugin with tests, no extra dependency.
- **A small vocabulary instead of plumbing.** `threadball`, `thread`, `tighten`, `loosen`, `knit` and `stitch` cover shared state, component state and data loading (Alpine and htmx underneath).
- **Data loading in one spread.** `stitch()` fetches JSON through htmx with loading, error and teardown handled. Requests are limited to an allowlist of hosts.
- **Animations by attribute.** `data-anim` scroll-in presets (GSAP) and `hover-lift` / `press` transitions, skipped for visitors who prefer reduced motion.
- **Fail loudly, not silently.** A misspelled section or component, an unclosed tag or a missing marker stops the build with a message naming the problem. One broken section script does not take down the rest of the page.
- **Safer defaults.** The title and description are escaped, section names cannot reach outside `src/sections/`, and uploaded filenames are never inserted as HTML.
- **Form that works as a handoff.** Required fields and the image upload are enforced, a dropped image is actually submitted, and the `action` is a clear placeholder for the backend.

## How to use

1. Copy this repo for the new microsite and run `yarn install`.
2. Run `yarn dev` and open the URL it prints.
3. Edit `site.config.js`: title, description, favicon (a file in `public/`), theme and which sections to show.
4. Replace the placeholder content in `src/sections/*.html` with the real copy and images. Put images in `public/`.
5. Set the form's `action` in `src/sections/form.html` to the backend endpoint (it posts `multipart/form-data`, including the uploaded `image`).
6. Run `yarn build` and hand over the `dist/` folder. It is unminified so it stays readable.

Use `yarn test` to check the section and component plugin after changing it.

## Pick sections

Edit `site.config.js`:

```js
export default {
  title: 'Landing Page',
  description: 'A landing page built with Knit and Stitches', // <meta name="description">
  favicon: '/favicon.svg', // file in public/
  theme: 'theme-b', // class on <html> and the CSS prefix
  stitches: ['hero', 'content', 'shop', 'form', 'footer'], // sections on the page, in order
}
```

`title`, `theme` and `stitches` are required. `description` and `favicon` are optional: leave a key out and the matching tag in `index.html` is left as it is (an empty description, `/favicon.svg`).

Each name maps to `src/sections/<name>.html`. An unknown name fails the build and names the missing file. Names may use letters, digits, `-` and `_`. Restart `yarn dev` after editing the config (it restarts itself).

## Animations

Add `data-anim="<preset>"` to any element to animate it in once when it scrolls into view. Presets: `fade`, `fade-up`, `fade-down`, `fade-left`, `fade-right`, `zoom-in`, `zoom-out`. Optional, all in ms:

- `data-anim-duration="600"`
- `data-anim-delay="200"`
- `data-anim-stagger="100"`: animate the element's children one after another (for lists and grids) instead of the element itself

It runs on GSAP with ScrollTrigger and is skipped for visitors who prefer reduced motion. To add a preset, add a line to `presets` in `src/main.js`.

Hover/press transitions are Tailwind utilities defined in `src/style.css`:

- `hover-lift`: card rises with a shadow on hover
- `press`: button brightens on hover and shrinks slightly when clicked

They take Tailwind variants, e.g. `lg:hover-lift`.

## Components

Small reusable pieces are HTML files in `src/components/`. Use one in a section as an `<x-name>` tag; the build replaces it with the file's markup, so the output is still plain HTML.

```html
<x-input label="Email" type="email" name="email" placeholder="Type your email" required />
<x-button type="submit" class="btn-primary w-full">Submit</x-button>
<x-modal name="details" labelledby="detailsTitle">
  <x-modal-header id="detailsTitle" title="Details" />
  <x-modal-body>…</x-modal-body>
</x-modal>
```

- Attributes become `{{name}}` in the component file. Values may use double quotes, single quotes or none. A bare attribute such as `required` fills in its own name; an attribute you leave out is empty.
- `{{attrs}}` receives every attribute the component file does not use by name, so `@click`, `x-on:*`, `data-*` and `aria-*` pass straight through (e.g. `<x-button @click="open = true">`).
- What goes between the tags fills `{{slot}}`. Components can be nested, including inside another of the same name.
- If a component uses `{{id}}` and you leave `id` out, it gets a unique one (`x-input-1`, `x-input-2`, …), so labels and inputs stay linked however many times the tag is used. Pass `id` when other markup needs to point at it.
- End a tag with `/>` or a matching `</x-name>`. An unknown or unclosed component fails the build and names the problem.
- Comments in a component file are usage notes and are dropped from the output. Each file starts with one showing its attributes.
- A component with its own state puts `x-data="<name>"` on its root and ships `src/components/<name>.js` calling `knit('<name>', ...)` (see [the knitting vocabulary](#the-knitting-vocabulary)).

| Component | Attributes |
|-----------|------------|
| `x-input` | `label`, `label-class`, `type`, `name`, `id` (optional), `placeholder`, `autocomplete`, `class`, `required` |
| `x-checkbox` | `name`, `id` (optional), `required`; slot = label text |
| `x-dropzone` | `label`, `name`, `id` (optional), `accept`, `required` (any number per page; state in `dropzone.js`) |
| `x-button` | `type`, `class` (`btn-primary` or `btn-link`); slot = text |
| `x-modal` | `name` (open it with `tighten('modal', '<name>')`, close with `loosen('modal')`), `labelledby`; slot = header and body |
| `x-modal-header` | `id`, `title` |
| `x-modal-body` | slot = content |
| `x-posts` | `limit`, `class`; latest posts from JSONPlaceholder via htmx, click one to open the `post` modal |
| `x-spinner` | `label` (read by screen readers), `class` (size it, e.g. `size-10`) |
| `x-countdown` | `to` (date, e.g. `2077-12-31T00:00:00`; add `Z` or `+07:00` to fix the time zone), `label`, `class`; slot = message once the date has passed |
| `x-item-card` | `sku` (unique per item; keys the saved cart), `name`, `price` (a number), `class`; slot = description. Keeps its own quantity; "Add to cart" lifts it into the `cart` thread |
| `x-cart` | `title`, `class`; lists the `cart` thread with remove, total (`currency` thread) and clear |

To add one, create `src/components/<name>.html` and use `<x-name>`. Put `{{attrs}}` on the element that should receive extra attributes.

`x-input`, `x-checkbox`, `x-dropzone` and `x-button` pass extra attributes to their `<input>` or `<button>`.

The styles behind them are classes in `src/components.css` (`card`, `heading`, `subheading`, `text-muted`, `label`, `input`, `checkbox-field`, `dropzone`, `btn`, `btn-primary`, `btn-link`, `modal-*`). Change a style there and every use updates. Tailwind classes in the markup still override them.

## The knitting vocabulary

State and data loading use a few words from `src/knit.js`, so a microsite never touches Alpine's or htmx's plumbing directly.

| Word | What it does |
|------|--------------|
| `threadball({ ... })` | Declares the shared state for the whole page, in `src/threadball.js`. Each key is a **thread**. |
| `thread('name')` | Reads a thread. In markup you can also just write its name. |
| `tighten('name', value)` | Sets a thread. Every component that reads it updates. |
| `loosen('name')` | Puts a thread back to its starting value. |
| `block(value)` | In `threadball()`: the thread keeps its value across reloads (saved in `localStorage`). |
| `knit('name', () => ({ ... }))` | Gives a component its own state, used in markup as `x-data="name"`. |
| `stitch({ get, params })` | Spread into a knit to load JSON: adds `status`, `data`, `error` and `pull()`. |
| `stitches: [...]` | In `site.config.js`: the sections on the page, in order. |

**Shared state** lives in one place:

```js
// src/threadball.js
threadball({
  modal: null,        // which <x-modal> is open
  selectedPost: null,
});
```

```html
<button @click="tighten('modal', 'details')">Open details</button>
<p x-text="selectedPost?.title"></p>
```

**Keeping a thread across reloads:** wrap its starting value in `block()`. Blocking is what knitters do to set a finished piece so it keeps its shape.

```js
// src/threadball.js
cart: block([]),  // saved as "threadball:cart" in localStorage
```

Every `tighten` and `loosen` is saved, so `loosen('cart')` empties the saved cart too. A saved value that cannot be read is dropped and the thread starts fresh. Only block plain data (arrays, objects, strings, numbers); it is stored as JSON.

**A component** gets its own state with `knit`, and talks to others only through threads:

```js
// src/components/counter.js  ->  <div x-data="counter">
import { knit, tighten } from '../knit.js';

knit('counter', () => ({
  count: 0,
  add() { this.count++; },
  showDetails() { tighten('modal', 'details'); },
}));
```

**Lifting state up.** Keep a value in the component while only it cares, and move it into a thread once another component needs it. `x-item-card` and `x-cart` in the `shop` section show this: each card keeps its own quantity, and "Add to cart" calls `tighten('cart', …)`. The cart and every card's "N in cart" line read that same thread, so none of them knows about the others. The `cart` thread is blocked, so the cart survives a reload.

Every file in `src/components/*.js` is loaded automatically. Never write `x-data="{ … }"` in markup; make a `knit` instead.

**Loading data** is one spread. `stitch` makes the request through htmx, tracks loading, success and errors, and cancels the request if the component is removed:

```js
// src/components/posts.js
knit('posts', () => ({
  ...stitch({
    get: 'https://jsonplaceholder.typicode.com/posts',
    params() { return { _limit: this.limit }; },
  }),
  limit: 5,
  more() { this.limit += 5; this.pull(); },
}));
```

```html
<p x-show="status === 'loading'">Loading…</p>
<p x-show="status === 'error'" x-text="error"></p>
<template x-for="post in data" :key="post.id">…</template>
```

It loads on start. If the knit has its own `init()`, call `this.pull()` there. Requests may only go to the hosts in `htmxHosts` in `src/main.js`; anything else ends in `status = 'error'` with a message naming the host to add.

Mistakes fail loudly: `tighten('nope', 1)` throws `Unknown settable thread "nope"`, and a missing `stitches` list stops the build.

## Add a section

1. Create `src/sections/<name>.html`. The root element needs `data-section="<name>"`.
2. Optional state: create `src/sections/<name>.js` and call `knit('<name>', ...)` in it (use `x-data="<name>"` in the HTML). It is only loaded when the section is on the page. For DOM work outside Alpine, it may also export `init(root, Alpine)`, which runs once per matching element before Alpine starts.
3. Add `<name>` to `stitches` in `site.config.js`.

A section can be listed more than once. Write `{{uid}}` where an id or name must differ per copy: it becomes `<name>-1`, `<name>-2`, … (the `form` section uses it for its agreement modal: `tighten('modal', 'agreement-{{uid}}')`).

## Commands

```bash
yarn dev    # dev server, reloads when section files change
yarn build  # output in dist/
yarn test   # tests for the section and component plugin
```

## Hosting under a subpath

Built asset URLs are absolute (`/assets/...`, `/favicon.svg`), so the page works at the domain root. For a subpath, set `base: '/sub/'` in `vite.config.js` and prefix `favicon` in `site.config.js` the same way (the favicon path is not rewritten by `base`).

## Contributing

Issues and pull requests are welcome. Read [CONTRIBUTING.md](CONTRIBUTING.md) for setup and conventions, and follow the [code of conduct](CODE_OF_CONDUCT.md).

## License

[MIT](LICENSE)
