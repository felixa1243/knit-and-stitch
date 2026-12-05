// The example page: `yarn dev` serves it, `yarn build:example` writes it to example/dist/.
// It imports the library by its package name; the alias points that at ../src, so edits to the
// library show up in the page straight away.
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import tailwindcss from '@tailwindcss/vite';
import prefixSelector from 'postcss-prefix-selector';
import sectionsPlugin from '../vite/sections-plugin.ts';
import siteConfig from './site.config.ts';

const here = (p: string) => fileURLToPath(new URL(p, import.meta.url));

export default defineConfig({
    root: here('.'),
    resolve: {
        alias: { 'knit-and-stitches': here('../src/index.ts') },
    },
    plugins: [
        tailwindcss(),
        sectionsPlugin(siteConfig, here('src/sections'), here('src/components')),
    ],
    css: {
        // every rule is prefixed with html.<theme>, so a theme class on <html> scopes the styles
        postcss: { plugins: [prefixSelector({ prefix: `html.${siteConfig.theme}` })] },
    },
    build: {
        outDir: here('dist'),
        emptyOutDir: true,
        cssMinify: false,
        minify: false,
    },
});
