// `yarn build`: the knit-and-stitches library. Bundles src/index.ts into dist/ as an ES module and a script-tag build.
// Alpine and htmx are not imported by the library: the page hands them over with use(); tsc then adds the .d.ts types
// (tsconfig.lib.json). Unminified, like the example page, so it stays readable.
// The example page has its own config: example/vite.config.ts.
import { defineConfig } from 'vite';

export default defineConfig({
    publicDir: false,
    build: {
        outDir: 'dist',
        emptyOutDir: true,
        minify: false,
        lib: {
            entry: 'src/index.ts',
            name: 'Knit', // the global for the script-tag build: window.Knit
            formats: ['es', 'iife'],
            fileName: (format) => (format === 'es' ? 'knit.js' : 'knit.iife.js'),
        },
    },
});
