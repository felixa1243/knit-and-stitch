# Section-based Boilerplate Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Pick a landing page's sections, order and theme from `site.config.js`, with only enabled sections shipped.

**Architecture:** A local Vite plugin stitches `src/sections/<name>.html` files into an `<!-- sections -->` marker in `index.html` and sets title/theme. `main.js` lazy-loads `src/sections/<name>.js` only for sections present on the page, then starts Alpine.

**Tech Stack:** Vite 6.4, Tailwind 4.3, Alpine 3.17, AOS, Node 24 built-in test runner (`node --test`, no new deps).

**Spec:** `docs/superpowers/specs/2026-12-05-section-based-boilerplate-design.md`

## Global Constraints

- No new dependencies. Tests use `node:test` + `node:assert/strict`.
- Built HTML stays unminified and readable (`minify: false`, `cssMinify: false` stay).
- Existing markup moves as-is; no restyling.
- Config shape: `{ title: string, theme: string, sections: string[] }`, default export of `site.config.js`.
- Section root element carries `data-section="<name>"`.
- Marker in `index.html` is exactly `<!-- sections -->`.

## Review Focus

1. Config names a section with no `.html` file → build fails naming `src/sections/<name>.html` (Task 1 test).
2. Same section listed twice → both copies render and each gets its own JS init, scoped to its root (Task 1 test + Task 3 `init(root)` scoping).
3. Page with no form section → no console errors (Task 3 browser check).
4. `sections: []` → page builds with empty body content (Task 1 test).
5. `index.html` missing the marker → build fails with a clear error instead of silently shipping an empty page (Task 1 test).

## Execution

- **Method:** subagent-driven (`superpowers:subagent-driven-development`): a fresh implementer subagent per task, a fresh reviewer subagent per task before the next starts, and a whole-branch review at the end of each phase.
- **Phases run one at a time.** Each phase ends with its gate. Stop at the gate and get the user's go-ahead before starting the next phase.
- **Status:** plan only. No phase has started.

| Phase | Tasks | Delivers | Gate |
| --- | --- | --- | --- |
| 1. Foundation | 0, 1 | Dependency commit; tested stitching plugin, not yet used by the page | `yarn test` passes, `yarn build` unchanged |
| 2. Sections | 2 | Page built from `src/sections/*.html` + `site.config.js` | Built page matches the old one; disabled sections absent |
| 3. Behaviour | 3 | Per-section JS loading; 3 upload bugs fixed | Browser check passes with and without the form section |
| 4. Docs | 4 | README for the new setup | README steps work on a fresh clone |

---

## Phase 1: Foundation

### Task 0: Commit the dependency update

- [ ] **Step 1:** `git add package.json yarn.lock && git commit -m "chore: update dependencies to latest patch releases"`

### Task 1: Stitching plugin

**Files:**
- Create: `vite/sections-plugin.js`
- Create: `vite/sections-plugin.test.js`
- Modify: `package.json` (add `"test": "node --test vite/"`)

**Interfaces:**
- Produces: `export function stitchSections(html: string, config: {title, theme, sections}, readSection: (name: string) => string | null): string`
- Produces: `export default function sectionsPlugin(config, dir = 'src/sections'): import('vite').Plugin`

- [ ] **Step 1: Write failing tests** in `vite/sections-plugin.test.js`:

```js
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { stitchSections } from './sections-plugin.js';

const shell = '<html lang="en" class="old"><head><title>Vite App</title></head><body><!-- sections --></body></html>';
const files = { hero: '<section data-section="hero">H</section>', footer: '<footer data-section="footer">F</footer>' };
const read = (n) => files[n] ?? null;
const cfg = (sections) => ({ title: 'Brand', theme: 'theme-x', sections });

test('stitches sections in config order', () => {
  const out = stitchSections(shell, cfg(['footer', 'hero']), read);
  assert.ok(out.indexOf('>F<') < out.indexOf('>H<'));
  assert.ok(!out.includes('<!-- sections -->'));
});
test('sets title and theme class', () => {
  const out = stitchSections(shell, cfg([]), read);
  assert.match(out, /<title>Brand<\/title>/);
  assert.match(out, /<html lang="en" class="theme-x">/);
});
test('duplicate section renders twice', () => {
  assert.equal(stitchSections(shell, cfg(['hero', 'hero']), read).split('>H<').length - 1, 2);
});
test('empty sections list builds', () => {
  assert.match(stitchSections(shell, cfg([]), read), /<body>\s*<\/body>/);
});
test('missing section throws with its path', () => {
  assert.throws(() => stitchSections(shell, cfg(['nope']), read), /src\/sections\/nope\.html/);
});
test('missing marker throws', () => {
  assert.throws(() => stitchSections('<html><body></body></html>', cfg([]), read), /<!-- sections -->/);
});
```

- [ ] **Step 2:** `yarn test` → FAIL (module not found).
- [ ] **Step 3: Implement `stitchSections`** — string replace of the marker with sections joined by `\n`, regex replace of `<title>…</title>` and the `class="…"` on `<html …>`. Error text: `Section "<name>" not found: src/sections/<name>.html` and `index.html is missing the <!-- sections --> marker`.
- [ ] **Step 4: Implement `sectionsPlugin`** — `transformIndexHtml` calls `stitchSections` with a reader that returns `fs.readFileSync(path.resolve(dir, name + '.html'), 'utf8')` or `null` if the file doesn't exist. `configureServer(server)`: `server.watcher.add(dir)`; on `change`/`add`/`unlink` of a `.html` under `dir`, `server.ws.send({ type: 'full-reload' })`. (Edits to `site.config.js` already restart the dev server because `vite.config.js` imports it.)
- [ ] **Step 5:** `yarn test` → 6 passing.
- [ ] **Step 6:** `git add vite package.json && git commit -m "feat: add sections stitching plugin"`

**Phase 1 gate:** `yarn test` → 6 passing; `yarn build` passes and `dist/index.html` is unchanged (the plugin isn't wired in yet). Branch review, then stop for the user.

---

## Phase 2: Sections

### Task 2: Split markup into sections and wire up config

**Files:**
- Create: `site.config.js`, `src/sections/hero.html`, `src/sections/content.html`, `src/sections/form.html`, `src/sections/footer.html`
- Modify: `index.html`, `vite.config.js`, `postcss.config.js`

**Interfaces:**
- Consumes: `sectionsPlugin(config)` from Task 1.
- Produces: `site.config.js` default export `{ title: 'Brand Campaign', theme: 'theme-b', sections: ['hero', 'content', 'form', 'footer'] }`.

- [ ] **Step 1:** Before changing anything, `yarn build && cp dist/index.html /tmp/before.html` for the comparison in Step 5.
- [ ] **Step 2:** Move markup out of `index.html` unchanged: HERO div → `hero.html`; "Section 2" div → `content.html`; the FORM div **plus** the T&C modal → `form.html`, wrapped in one `<div data-section="form" x-data="form">`; footer div → `footer.html`. Add `data-section="<name>"` to each other section's root. Remove `x-data="datas"` from `<body>`. `index.html` body = `<!-- sections -->` + the module script tag.
- [ ] **Step 3:** `vite.config.js`: add `sectionsPlugin(siteConfig)` to `plugins`; delete the invalid `html: 'index.html'` line.
- [ ] **Step 4:** `postcss.config.js`: import `site.config.js`, prefix = `` `html.${siteConfig.theme}` ``.
- [ ] **Step 5:** `yarn build` passes; `dist/index.html` contains the four sections in order, `<title>Brand Campaign</title>` and `class="theme-b"`. Diff against `/tmp/before.html`: only expected differences (wrappers, `data-section`, title, asset hashes).
- [ ] **Step 6:** Set `sections: ['hero', 'footer']`, `yarn build`, confirm `dist/index.html` has no `form__validate`. Restore the config.
- [ ] **Step 7:** Commit: `feat: build page from section files listed in site.config.js`

**Phase 2 gate:** Task 2 Steps 5 and 6 pass. Branch review, then stop for the user.

---

## Phase 3: Behaviour

### Task 3: Per-section JS and form fixes

**Files:**
- Create: `src/sections/form.js`
- Modify: `src/main.js`, `src/style.css` (`.img-preview` → `.image-preview`)

**Interfaces:**
- Produces: a section module contract — `export function init(root: HTMLElement, Alpine): void`. Called once per `[data-section]` element whose name has a module.
- `form.js` registers `Alpine.data('form', () => ({ startDate: '30th Apr 2025', endDate: '30th Apr 2025', showFormTitle: true, showHTP: false, modalIsOpen: false }))` and attaches upload handlers using `root.querySelector(...)` only (never `document`).

- [ ] **Step 1: `main.js`** — keep Alpine/focus/AOS/iconify setup. Then:

```js
const modules = import.meta.glob('./sections/*.js');
(async () => {
  for (const root of document.querySelectorAll('[data-section]')) {
    const load = modules[`./sections/${root.dataset.section}.js`];
    if (load) (await load()).init(root, Alpine);
  }
  Alpine.start();
})();
```

(An async wrapper instead of top-level `await`: Vite 6's default build target doesn't allow top-level `await`.)

- [ ] **Step 2: `form.js`** — move the upload code from `main.js` into `init`, scoped to `root`, with the three fixes:
  - drop handler sets `fileInput.files = e.dataTransfer.files` (first file only) so the dropped receipt is submitted;
  - old-preview selector uses `.image-preview figure`;
  - caption built with `document.createElement('figcaption')` + `textContent = file.name`;
  - alert text: `Please compress your image below 10MB`.
- [ ] **Step 3: Browser check** (`yarn dev`): drop an image → preview shows once; drop a second → replaces the first; submit → request includes `receipt_photo`; T&C link opens the modal, Esc closes it; no console errors.
- [ ] **Step 4:** Set `sections: ['hero', 'footer']` → page loads with no console errors and no `form` chunk requested in the network tab. Restore.
- [ ] **Step 5:** `yarn build` passes. Commit: `feat: load section scripts on demand; fix receipt upload bugs`

**Phase 3 gate:** Task 3 Steps 3 and 4 pass. Branch review, then stop for the user.

---

## Phase 4: Docs

### Task 4: Docs touch-up

- [ ] **Step 1:** Add a short `README.md`: how to pick sections in `site.config.js`, how to add a section (`src/sections/<name>.html` with `data-section`, optional `<name>.js` exporting `init(root, Alpine)`), `yarn dev / build / test`.
- [ ] **Step 2:** Commit: `docs: explain section-based setup`

**Phase 4 gate:** following the README on a fresh clone, adding a dummy section and enabling it works. Final whole-branch review.

---

## Later (not planned in detail)

The rest of the fix list stays out of this plan: terms checkbox `required`, purchase value input type, form submit handling, `text-primary`/`gsap`/`.btn-pill` cleanup, placeholder title/favicon/meta, label contrast. Plan these as a Phase 5 once Phases 1–4 land.
