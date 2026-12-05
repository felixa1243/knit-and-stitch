import { defineConfig } from "vite";
import tailwindcss from "@tailwindcss/vite";
import sectionsPlugin from "./vite/sections-plugin.js";
import siteConfig from "./site.config.js";
export default defineConfig({
    plugins: [
        tailwindcss(),
        sectionsPlugin(siteConfig)
    ],
    build: {
        cssMinify: false,
        minify: false
    },
});
