# Knit and Stitches site

A landing page stitched from plain HTML sections and components.

```sh
npm install
npm run dev        # serve with hot reload
npm run build      # write the site to dist/
npm run preview    # serve dist/
```

## Where things live

- `site.config.ts`: title, theme and the list of sections on the page, in order.
- `src/sections/<name>.html`: one file per section (a `<name>.ts` next to it holds its state).
- `src/components/<name>.html`: components, used on the page as `<x-name>`.
- `src/main.ts`: start-up. `src/threadball.ts`: state shared between sections.
- `public/`: files served as they are.

Library docs: https://github.com/felixa1243/knit-and-stitch#readme
