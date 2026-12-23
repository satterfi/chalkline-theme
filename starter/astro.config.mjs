// Astro settings for this site. Almost everything comes from src/site.json,
// so the same file works unchanged for every site that uses the theme.
import { defineConfig } from 'astro/config';
import chalkline from 'chalkline-theme';
import site from './src/site.json';

export default defineConfig({
  site: site.url,                          // used for canonical links
  trailingSlash: 'always',                 // addresses end in "/", like the old WordPress ones
  // Resize every image at build time and give the browser several sizes to pick from.
  image: { layout: 'constrained', responsiveStyles: true },
  // Chalkline adds the pages, the settings and the redirects.
  integrations: [chalkline(site)],
});
