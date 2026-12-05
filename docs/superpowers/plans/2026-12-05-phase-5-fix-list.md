# Phase 5: Fix list — Implementation Plan

> Continues `2026-12-05-section-based-boilerplate.md` (Phases 1–4 done). Same rules: no new dependencies, no restyling beyond what a fix needs, built HTML stays unminified. Status: plan only, nothing started.

**Goal:** Clear the "Later" list so the boilerplate ships clean defaults a backend developer can take over.

## Calls I made (check these)

- **Form submit:** keep the native `<form method="post" enctype="multipart/form-data">`. No fetch/JS submit, because the backend developer decides where it posts. The fix is making `action` an obvious placeholder (`action="/submit"` with an HTML comment above it) instead of the silent `action=""`.
- **Page metadata** (title, favicon, description) comes from `site.config.js`, not hand-edited in `index.html`. This extends the plugin that already fills `<title>`.
- **Label contrast:** change labels from `text-gray-400` to `text-gray-600` (passes WCAG AA 4.5:1 on white; gray-400 does not). Placeholder/hint text is left alone.
- **`.btn-pill`, `gsap`, `text-primary`:** delete rather than define, since nothing uses them (`.btn-pill` and `gsap` are unused; `text-primary` has no CSS rule and does nothing).

## Tasks

### Task 1: Form field fixes (`src/sections/form.html`)

- `tnc` checkbox gets `required`.
- Purchase value: `type="number" inputmode="decimal" min="0" step="0.01"`.
- `action="/submit"` placeholder + comment (see calls).
- Labels `text-gray-400` → `text-gray-600`; remove the empty `class=""` on the checkbox and the no-op `text-primary` classes.
- Check (browser, `yarn dev`): submit empty form → browser blocks on required fields; unticked terms blocks; negative amount blocks; ticked + valid → request goes to `/submit` and includes `receipt_photo`.

### Task 2: Dead code cleanup

- `yarn remove gsap`; delete `.btn-pill` from `src/style.css`.
- Check: `yarn build` passes; `grep -rn "gsap\|btn-pill" src index.html` is empty.

### Task 3: Metadata from config

- **Files:** `site.config.js`, `vite/sections-plugin.js`, `vite/sections-plugin.test.js`, `index.html`, `README.md`.
- Config gains `description: string` and `favicon: string` (path under `public/`, default `/favicon.svg`). Rename `public/vite.svg` → `public/favicon.svg`.
- `index.html`: replace the hard-coded icon link with `<link rel="icon" href="/vite.svg">` kept as the shape the plugin rewrites, and add `<meta name="description" content="">`.
- `stitchSections` sets the icon `href` and meta description (HTML-escaped, `"` too since it lands in an attribute). A missing tag in the shell throws, like the marker does.
- Tests first: sets favicon and description; escapes quotes in description; missing tag throws.
- README: document the two new keys.

## Review Focus

1. A description containing `"` or `&` cannot break out of the attribute (Task 3 test).
2. Existing `{title, theme, sections}` configs without the new keys still build (defaults or a clear error: pick defaults, tested).
3. Submit with a valid file still carries `receipt_photo` after the field changes.
4. Disabled form section: no leftover required/validation behaviour on the page.

## Execution and gates

One task per commit, in order (Tasks 1 and 2 are independent; Task 3 is the only one touching the plugin). Gate: `yarn test` passes, `yarn build` passes, the Task 1 browser check passes, then a whole-branch review. Stop for the user.

## Not in this phase

Duplicate `form` sections (fixed IDs), the plugin's `<html>` regex variants, the watcher path check, and any real backend or fetch submit handling.
