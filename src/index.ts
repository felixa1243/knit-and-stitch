// The knit-and-stitches package: the knit runtime, its types, and the Alpine and htmx it runs on.
// `yarn build` bundles this file (Alpine, htmx and @alpinejs/persist included) into dist/:
//
//   ES module    import { threadball, knit, Alpine } from 'knit-and-stitches'   (dist/knit.js + .d.ts types)
//   script tag   <script src="knit.iife.js"></script>  ->  window.Knit.threadball, Knit.knit, Knit.Alpine…
//
// Declare the threadball and knits first, then call Alpine.start() once (the page's
// <body> needs x-data="threadball" for shared threads to reach markup). example/ is a full page built this way.
import Alpine from 'alpinejs';
import htmx from 'htmx.org';

declare global {
    interface Window { Alpine: typeof Alpine }
}
window.Alpine ??= Alpine; // Alpine's plugins and devtools look for it here

export { allowHosts, block, knit, loosen, stitch, thread, threadball, tighten } from './knit.js';
export { money } from './format.js';
export type {
    KnitFactory, SettableThreadName, Stitch, StitchOptions, StitchParams, StitchStatus, ThreadName, Threads, ThreadValue,
} from './types.js';
export { Alpine, htmx };
