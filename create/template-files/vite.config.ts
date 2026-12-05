// `vite` serves the page, `vite build` writes it to dist/.
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import tailwindcss from '@tailwindcss/vite';
import prefixSelector from 'postcss-prefix-selector';
import sectionsPlugin from 'knit-and-stitches/vite';
import siteConfig from './site.config.ts';

const here = (p: string) => fileURLToPath(new URL(p, import.meta.url));

export default defineConfig({
    root: here('.'),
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
