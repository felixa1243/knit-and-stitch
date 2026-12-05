<p align="center">
  <img src="docs/logo-wordmark.svg" alt="Knit and Stitches" width="420" />
</p>

<p align="center"><strong>Stitch landing pages together from plain HTML pieces.</strong></p>

# Knit and Stitches

Knit and Stitches is a microsite boilerplate. You knit small **components** (inputs, buttons, modals) into **sections**, and stitch sections into a single landing page. You pick the sections, their order and the theme in `site.config.js`; only the enabled sections end up in the built page. Output is unminified so it can be handed to a backend developer.

**Docs:** [How it is built](docs/ARCHITECTURE.md) · [Contributing](CONTRIBUTING.md) · [Code of conduct](CODE_OF_CONDUCT.md) · [License](LICENSE)

## The problem this solves

**Primary problem:** use Node libraries (Tailwind, Alpine, htmx, GSAP, Iconify) on plain, vanilla HTML without the overhead of a framework. No React/Vue/Astro, no templating engine, no runtime dependency beyond the libraries themselves. Vite only bundles; the output is ordinary HTML, CSS and JS that a backend developer can read and take over.

**What it gives you**

- **One page, many variants.** Sections live in their own files and are switched on, off and reordered from `site.config.js`. A new microsite is a copy of the repo plus a config edit, not a rewrite.
- **HTML components without a framework.** `<x-input>`, `<x-button>`, `<x-modal>` and friends are plain HTML files expanded at build time, so `dist/` holds ordinary markup.
- **Only what is enabled ships.** Disabled sections are absent from the built HTML, and their JavaScript is never loaded. Stitching and component expansion are one small local Vite plugin with tests, no extra dependency.
- **State in one model.** Every piece of Alpine state is a named `Alpine.data`; shared values live in one `root` and reach every component through Alpine's scope.
- **htmx wired to Alpine.** htmx makes requests, Alpine holds and renders the result, with loading, error and teardown handled. Requests are limited to an allowlist of hosts.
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
  sections: ['hero', 'content', 'form', 'footer'], // order = page order
}
```

`title`, `theme` and `sections` are required. `description` and `favicon` are optional: leave a key out and the matching tag in `index.html` is left as it is (an empty description, `/favicon.svg`).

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
<x-input label="Email" type="email" name="email" id="email" placeholder="Type your email" required />
<x-button type="submit" class="btn-primary w-full">Submit</x-button>
<x-modal name="details" labelledby="detailsTitle">
  <x-modal-header id="detailsTitle" title="Details" />
  <x-modal-body>…</x-modal-body>
</x-modal>
```

- Attributes become `{{name}}` in the component file. Values may use double quotes, single quotes or none. A bare attribute such as `required` fills in its own name; an attribute you leave out is empty.
- `{{attrs}}` receives every attribute the component file does not use by name, so `@click`, `x-on:*`, `data-*` and `aria-*` pass straight through (e.g. `<x-button @click="open = true">`).
- What goes between the tags fills `{{slot}}`. Components can be nested.
- End a tag with `/>` or a matching `</x-name>`. An unknown or unclosed component fails the build and names the problem.
- Comments in a component file are usage notes and are dropped from the output. Each file starts with one showing its attributes.
- A component with its own state puts `x-data="<name>"` on its root and ships `src/components/<name>.js` registering `Alpine.data('<name>', ...)` (see [State](#state)).

| Component | Attributes |
|-----------|------------|
| `x-input` | `label`, `label-class`, `type`, `name`, `id`, `placeholder`, `autocomplete`, `class`, `required` |
| `x-checkbox` | `name`, `id`, `required`; slot = label text |
| `x-dropzone` | `label`, `name`, `id`, `accept`, `required` (any number per page, each with its own `id`; state in `dropzone.js`) |
| `x-button` | `type`, `class` (`btn-primary` or `btn-link`); slot = text |
| `x-modal` | `name` (open it with `openModal('<name>')`), `labelledby`; slot = header and body |
| `x-modal-header` | `id`, `title` |
| `x-modal-body` | slot = content |
| `x-posts` | `limit`, `class`; latest posts from JSONPlaceholder via htmx, click one to open the `post` modal |

To add one, create `src/components/<name>.html` and use `<x-name>`. Put `{{attrs}}` on the element that should receive extra attributes.

`x-input`, `x-checkbox`, `x-dropzone` and `x-button` pass extra attributes to their `<input>` or `<button>`.

The styles behind them are classes in `src/components.css` (`card`, `heading`, `subheading`, `text-muted`, `label`, `input`, `checkbox-field`, `dropzone`, `btn`, `btn-primary`, `btn-link`, `modal-*`). Change a style there and every use updates. Tailwind classes in the markup still override them.

## State

All Alpine state is registered with `Alpine.data`; markup only names it (`x-data="posts"`), it never holds data inline.

- **`root`** (`src/root.js`, on `<body x-data="root">`) holds shared state: a date range (`dateRangeLabel`), which modal is open (`activeModal`, `openModal(name)`, `closeModal()`) and the selected post (`selectedPost`).
- **Component and section state** has its own name: `modal`, `dropzone`, `posts` in `src/components/<name>.js`, `form` in `src/sections/form.js`.
- **Passing state between components goes through root.** Every component sits inside `<body x-data="root">`, so Alpine's scope lets it read and set root's values directly. When one component sets a root value, every component reading it updates. Example: `x-posts` sets `selectedPost` and calls `openModal('post')`; the `post` modal reads both.

A component script looks like this, and is registered automatically:

```js
// src/components/counter.js  ->  <div x-data="counter">
export default (Alpine) => Alpine.data('counter', () => ({
  count: 0,
  add() { this.count++; },
  showDetails() { this.openModal('details'); }, // root's methods and values are reachable through this
}));
```

## htmx

htmx makes requests; Alpine holds and renders state. `x-posts` (`src/components/posts.{html,js}`) is the example:

- **Alpine starts htmx.** The element has `hx-get` and a custom `hx-trigger="posts:load"`; the Alpine component fires it from `init()`, `reload()` and `more()`, so requests follow component state, not page load order.
- **Alpine state goes into the request.** `htmx:configRequest` adds `limit` as `_limit`.
- **htmx lifecycle updates Alpine.** `htmx:beforeRequest` sets `status = 'loading'`, `htmx:afterRequest` parses the JSON into `posts` or sets `error`, `htmx:timeout` sets `error`. `hx-swap="none"` because the API returns JSON, not HTML. `destroy()` aborts a request still in flight.
- **Swapped HTML and Alpine-rendered markup.** HTML that htmx swaps in is initialised by Alpine automatically. Markup that Alpine renders itself (`x-for`, `x-if`) containing `hx-*` attributes needs `x-htmx` on that element, so htmx processes it.

htmx may only call the hosts listed in `htmxHosts` in `src/main.js` (this site and `jsonplaceholder.typicode.com`). Add your API's host there.

## Add a section

1. Create `src/sections/<name>.html`. The root element needs `data-section="<name>"`.
2. Optional behaviour: create `src/sections/<name>.js` exporting `init(root, Alpine)`. It runs once per matching element on the page, before Alpine starts, and should only look inside `root`. It is never loaded if the section isn't enabled.
3. Add `<name>` to `sections` in `site.config.js`.

Listing the `form` section twice is not supported (fixed element IDs).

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
