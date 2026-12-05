# Section-based microsite boilerplate — design

Date: 2026-12-05 · Status: draft, awaiting approval

## Intent

Turn the contest-only template into a starter for any single landing page. A new microsite is a copy of this repo where you pick which sections appear, in what order, and the theme. The output stays plain, readable HTML that a backend developer can take over, which is why minification is off.

## Goals

- Sections live in their own files and are switched on/off from one config file.
- Only enabled sections end up in the built page (HTML, CSS and JS).
- A section's JS runs only when that section is on the page (today the upload code crashes without the form).
- Adding a new section type = adding files, no other wiring.

## Non-goals

- Multiple pages per site, routing, a CMS, or per-section props/templating.
- Switching to a component framework (Astro etc.) or adding a templating dependency.
- Changing the visual design of existing sections.

## Anti-goals

- Built HTML that is harder to read or hand off than today's.
- Hidden/disabled sections still shipping in the output.

## Approaches considered

| Approach | Trade-off | Decision |
| --- | --- | --- |
| A. All sections in `index.html`, toggled by Alpine flags | Least code, but disabled markup still ships and the file keeps growing | Rejected |
| **B. Section files stitched into `index.html` at build time by a tiny local Vite plugin** | Clean output, only enabled sections ship; one small plugin to own | **Chosen by the user** |
| C. Move to Astro / a component framework | Real components, but a rewrite and loses the plain-HTML handoff | Rejected |

## Design

### Files

```
site.config.js            # sections, theme, page title
index.html                # shell: <head>, <!-- sections --> marker, script tag
vite/sections-plugin.js   # the stitching plugin (~15–25 lines, no deps)
src/main.js               # Alpine/AOS boot + per-section JS loader
src/sections/
  hero.html
  content.html            # today's "Section 2"
  form.html               # HTP card + entry form + T&C modal
  form.js                 # upload preview + Alpine data (moved from main.js)
  footer.html
```

### Config (`site.config.js`)

```js
export default {
  title: 'Brand Campaign',
  theme: 'theme-b',            // class on <html> and the CSS prefix
  sections: ['hero', 'content', 'form', 'footer'],
}
```

### Stitching plugin

- `transformIndexHtml`: replace `<!-- sections -->` with the contents of `src/sections/<name>.html` for each name in `config.sections`, in order. Also fill in `<title>` and the `<html class>` theme.
- Unknown section name → build fails with a clear message naming the missing file.
- Dev server: watch `src/sections/*.html` and `site.config.js` and trigger a full page reload on change.

### Section JS

- Each section's root element carries `data-section="<name>"`.
- `main.js` uses `import.meta.glob('./sections/*.js')` (lazy). For each `[data-section]` on the page with a matching module, it imports and runs that module's `init()`. Alpine is started after all inits so sections can register `Alpine.data`.
- Sections not on the page are never loaded.

### Theme

- `postcss.config.js` reads `theme` from `site.config.js` instead of hard-coding `html.theme-b`.

## Calls I made (check these)

- One config file per site; a new microsite = a copy of the repo.
- The T&C modal stays inside `form.html`, since only the form and its HTP card open it.
- While moving the upload code into `form.js`, fix the 3 bugs on the fix list that live there: dropped file not attached to the input, preview class mismatch, filename inserted as HTML. The other fix-list items stay for later.
- Existing markup moves as-is into section files; no restyling.

## Left to the builder

- Exact plugin code and how it loads `site.config.js` (plain `import` in `vite.config.js` is enough).
- Wording of the "missing section" error.
