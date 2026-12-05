# Microsite boilerplate

A single landing page built from section files. You pick the sections, their order and the theme in `site.config.js`; only the enabled sections end up in the built page. Output is unminified so it can be handed to a backend developer.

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
