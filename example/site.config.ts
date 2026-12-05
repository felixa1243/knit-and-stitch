import type { SiteConfig } from '../vite/sections-plugin.ts';

export default {
  title: 'Landing Page',
  description: 'A landing page built with Knit and Stitches',
  favicon: '/favicon.svg', // file in example/public/
  theme: 'theme-b', // class on <html> and the CSS prefix
  stitches: ['hero', 'content', 'shop', 'form', 'footer'],
} satisfies SiteConfig;
