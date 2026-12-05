# Microsite boilerplate

A single landing page built from section files. You pick the sections, their order and the theme in `site.config.js`; only the enabled sections end up in the built page. Output is unminified so it can be handed to a backend developer.

## The problem this solves

**Primary problem:** use Node libraries (Tailwind, Alpine, GSAP, Iconify) on plain, vanilla HTML without the overhead of a framework. No React/Vue/Astro, no templating engine, no runtime dependency beyond the libraries themselves. Vite only bundles; the output is ordinary HTML, CSS and JS that a backend developer can read and take over.

**What was solved on top of that**

Going past the original goal (libraries on a single HTML file), the boilerplate now handles reuse across microsites:

- **One page, many variants.** Sections live in their own files and are switched on, off and reordered from `site.config.js`. A new microsite is a copy of the repo plus a config edit, not a rewrite.
- **Only what is enabled ships.** Disabled sections are absent from the built HTML, and their JavaScript is never loaded. The stitching is a small local Vite plugin (about 40 lines, no new dependency), with tests.
- **Per-section behaviour without a framework.** A section may ship a `<name>.js` exporting `init(root, Alpine)`. It loads lazily and only when the section is on the page, and it fixed a crash that happened whenever the form was missing.
- **Fail loudly, not silently.** A misspelled section, a missing marker or a bad section name stops the build with a message naming the problem. One broken section script no longer takes down the rest of the page.
- **Safer defaults.** Filenames are no longer inserted as HTML, the title and description are escaped, and section names cannot reach outside `src/sections/`.
- **Form that works as a handoff.** Required fields and the receipt upload are enforced, the dropped receipt is actually submitted, invalid files reset the preview, and the `action` is a clear placeholder for the backend.
- **Site-level settings in one place.** Title, description, favicon and theme come from `site.config.js`, and the CSS theme prefix follows the same value.
- **Clean-up.** Unused `gsap`, `.btn-pill`, dead classes and a leftover template asset were removed, and label contrast was raised to pass WCAG AA.

## How to use

1. Copy this repo for the new microsite and run `yarn install`.
2. Run `yarn dev` and open the URL it prints.
3. Edit `site.config.js`: title, description, favicon (a file in `public/`), theme and which sections to show.
4. Replace the placeholder content in `src/sections/*.html` with the real copy and images. Put images in `public/`.
5. Set the form's `action` in `src/sections/form.html` to the backend endpoint (it posts `multipart/form-data`, including `receipt_photo`).
6. Run `yarn build` and hand over the `dist/` folder. It is unminified so it stays readable.

Use `yarn test` to check the section-stitching plugin after changing it.

## Pick sections

Edit `site.config.js`:

```js
export default {
  title: 'Brand Campaign',
  description: 'Brand Campaign microsite', // <meta name="description">
  favicon: '/favicon.svg', // file in public/
  theme: 'theme-b', // class on <html> and the CSS prefix
  sections: ['hero', 'content', 'form', 'footer'], // order = page order
}
```

`title`, `theme` and `sections` are required. `description` and `favicon` are optional: leave a key out and the matching tag in `index.html` is left as it is (an empty description, `/favicon.svg`).

Each name maps to `src/sections/<name>.html`. An unknown name fails the build and names the missing file. Names may use letters, digits, `-` and `_`. Restart `yarn dev` after editing the config (it restarts itself).

## Animations

Add `data-anim="fade-up"` (or `fade-right`, `zoom-in`) to any element to animate it in once when it scrolls into view, and optionally `data-anim-duration="600"` (ms). It runs on GSAP with ScrollTrigger and is skipped for visitors who prefer reduced motion. To add a preset, add a line to `presets` in `src/main.js`.

## Add a section

1. Create `src/sections/<name>.html`. The root element needs `data-section="<name>"`.
2. Optional behaviour: create `src/sections/<name>.js` exporting `init(root, Alpine)`. It runs once per matching element on the page, before Alpine starts, and should only look inside `root`. It is never loaded if the section isn't enabled.
3. Add `<name>` to `sections` in `site.config.js`.

Listing the `form` section twice is not supported (fixed element IDs).

## Commands

```bash
yarn dev    # dev server, reloads when section files change
yarn build  # output in dist/
yarn test   # tests for the stitching plugin
```

## Hosting under a subpath

Built asset URLs are absolute (`/assets/...`, `/favicon.svg`), so the page works at the domain root. For a subpath, set `base: '/sub/'` in `vite.config.js` and prefix `favicon` in `site.config.js` the same way (the favicon path is not rewritten by `base`).
