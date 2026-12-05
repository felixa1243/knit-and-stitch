// The knit-and-stitches package: the knit runtime and its types. It imports neither Alpine nor htmx:
// the page hands them over with use() (see knit.ts), so it picks the copy and the version.
// `yarn build` bundles this file into dist/:
//
//   ES module    import { use, threadball, knit } from 'knit-and-stitches'   (dist/knit.js + .d.ts types)
//   script tag   <script src="knit.iife.js"></script>  ->  window.Knit.use, Knit.threadball, Knit.knit…
//
// Call use() first, then declare the threadball and knits, then Alpine.start() once (the page's
// <body> needs x-data="threadball" for shared threads to reach markup). example/ is a full page built this way.
export { allowHosts, block, knit, loosen, stitch, thread, threadball, tighten, use } from './knit.js';
export type { Engine, HtmxLike } from './knit.js';
export { money } from './format.js';
export type {
    KnitFactory, SettableThreadName, Stitch, StitchOptions, StitchParams, StitchStatus, ThreadName, Threads, ThreadValue,
} from './types.js';
