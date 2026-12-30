// The theme's Astro "integration": the one thing a site adds to astro.config.mjs.
//
//   import chalkline from 'chalkline-theme';
//   import site from './src/site.json';
//   export default defineConfig({ site: site.url, integrations: [chalkline(site)] });
//
// It (1) fills in default settings, (2) makes the settings available to every
// theme page, (3) adds the theme's pages to the site, and (4) sets up redirects.
// A site can override any page by creating its own file at the same address
// (for example src/pages/tags.astro); the site's own file always wins.
import { fileURLToPath } from 'node:url';
import { appendFile, readdir, readFile, stat, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

// Turns a path inside this package into an absolute file path.
const here = (p) => fileURLToPath(new URL(p, import.meta.url));

// Defaults. Anything in the site's src/site.json replaces these.
const DEFAULTS = {
  look: 'professional',         // "professional", "warm" or "accessible" (see global.css); old names still work
  latestArticleCountOnHomePage: 12,                // articles shown on the home page under the featured one
  showArticleCountsBesideTopics: true,             // show article counts beside categories and tags; set false in site.json to hide them
  showReadingTime: true,           // "4 min read" on cards and articles; set false to hide
  showRelatedArticles: true,            // related articles under each article; set false to hide
  relatedArticleCount: 3,              // how many related articles to show
  showOlderAndNewerArticleLinks: true,           // older/newer article links; set false to hide           // show "4 min read" on cards and articles; set false in site.json to hide it
  home: {
    // Which blocks the home page shows, top to bottom. Available: featured, topics,
    // carousel, tagCloud, latest. Keep "featured" first so it overlaps the header band.
    sections: ['featured', 'topics', 'latest'],
    carousel: { title: 'Explore', count: 10, order: 'random' }, // order: "random" or "latest"
    tagCloud: { title: 'Popular tags', count: 30 },             // how many tags to show
  },
  routes: {
    posts: 'post',              // /post/<name>/       use "" to put articles at /<name>/
    categories: 'post/category',// /post/category/<name>/
    tags: 'post/tag',           // /post/tag/<name>/
    tagCloud: 'tags',           // /tags/              use "" to turn the page off
    archive: 'articles',        // /articles/          use "" to turn the page off
  },
  archive: { title: 'Articles', intro: '' },
  tagCloud: { title: 'Tags', intro: '' },
  nav: [],
  footer: {},
  style: {},
  redirects: {},
  brokenLinksWithinThisSite: 'fail',    // internal links/assets validated at build: "fail", "warn" or "off"
  markLinksToOtherWebsitesWithArrow: true,      // mark external links (menu and article text) with an arrow; set false to hide it
  checkLinksToOtherWebsites: 'warn',    // external outlink report: "warn" or "off"
  siteSetupCheckWarnings: 'warn', // setup-check warnings: "warn", "fail" or "off"
  productionBranch: 'main',       // branch that publishes the live site
  themeUpdates: 'pull-request',   // weekly update: "pull-request", "merge-automatically" or "off"
};

export default function chalkline(site) {
  // Merge the site's settings over the defaults (routes are merged one by one).
  const config = {
    ...DEFAULTS, ...site,
    routes: { ...DEFAULTS.routes, ...site.routes },
    home: {
      ...DEFAULTS.home, ...site.home,
      carousel: { ...DEFAULTS.home.carousel, ...site.home?.carousel },
      tagCloud: { ...DEFAULTS.home.tagCloud, ...site.home?.tagCloud },
    },
    // Old look names from before 3.6.0 keep working.
    look: { mark: 'professional', navy: 'professional', miami: 'warm', teal: 'warm' }[site.look] ?? site.look ?? DEFAULTS.look,
    archive: { ...DEFAULTS.archive, ...site.archive },
    tagCloud: { ...DEFAULTS.tagCloud, ...site.tagCloud },
  };
  const VIRTUAL = 'virtual:chalkline-config';

  return {
    name: 'chalkline',
    hooks: {
      'astro:config:setup': ({ injectRoute, updateConfig }) => {
        updateConfig({
          // Old WordPress addresses that should forward to new ones.
          redirects: config.redirects,
          vite: {
            // Process the theme's .astro and .mjs files like the site's own files.
            ssr: { noExternal: ['chalkline-theme'] },
            plugins: [{
              // A tiny virtual file so theme pages can write: import site from 'virtual:chalkline-config'
              name: 'chalkline-config',
              resolveId: (id) => (id === VIRTUAL ? `\0${VIRTUAL}` : undefined),
              load: (id) => (id === `\0${VIRTUAL}` ? `export default ${JSON.stringify(config)}` : undefined),
            }],
          },
        });
        // One catch-all page builds every address (home, articles, topics, tags,
        // pages). The list of addresses is worked out in src/routes.mjs.
        injectRoute({ pattern: '/[...path]', entrypoint: here('./pages/router.astro') });
        injectRoute({ pattern: '/404', entrypoint: here('./pages/404.astro') });

        // Feed, sitemap and robots.txt, generated from the same content.
        injectRoute({ pattern: '/feed.xml', entrypoint: here('./pages/feed.xml.mjs') });
        injectRoute({ pattern: '/sitemap.xml', entrypoint: here('./pages/sitemap.xml.mjs') });
        injectRoute({ pattern: '/robots.txt', entrypoint: here('./pages/robots.txt.mjs') });
        // Full text of every article, for the filter box on listing pages.
        injectRoute({ pattern: '/search-index.json', entrypoint: here('./pages/search-index.json.mjs') });
      },

      // WordPress served the feed at /feed/. A real 301 (not a meta-refresh
      // page) so feed readers follow it: Cloudflare reads _redirects.
      'astro:build:done': async ({ dir, logger }) => {
        await appendFile(new URL('_redirects', dir), '/feed /feed.xml 301\n');
        // Links to other websites inside article text get the same arrow
        // as menu links. Own-domain links do not.
        // Done on generated HTML so it works with any Markdown setup.
        if (config.markLinksToOtherWebsitesWithArrow !== false) {
          const root0 = fileURLToPath(dir);
          const own0 = config.url ? new URL(config.url).host : null;
          const walk0 = async (d) => {
            for (const e of await readdir(d, { withFileTypes: true })) {
              const p = join(d, e.name);
              if (e.isDirectory()) await walk0(p);
              else if (e.name.endsWith('.html')) {
                const html = await readFile(p, 'utf8');
                const out = html.replace(/<a\b[^>]*href="(https?:\/\/[^"]+)"[^>]*>([\s\S]*?)<\/a>/g,
                  (m, href, inner) => {
                    if (new URL(href).host === own0) return m;
                    if (inner.includes('\u2197') || inner.includes('<img')) return m;
                    return m.replace(/<\/a>$/, ' <span aria-hidden="true">\u2197</span><span class="sr-only"> (external)</span></a>');
                  });
                if (out !== html) await writeFile(p, out);
              }
            }
          };
          await walk0(root0);
        }
        // Internal link check: every site-relative link and asset in the
        // generated HTML must point at a generated file. Deterministic,
        // no network. External links are NOT checked here; see
        // bin/check-links-to-other-websites.mjs for the other-websites report.
        if (config.brokenLinksWithinThisSite === 'off') return;
        const root = fileURLToPath(dir);
        const exists = async (p) => {
          for (const c of [p, join(p, 'index.html'), `${p.replace(/\/$/, '')}.html`]) {
            if (await stat(join(root, c)).catch(() => null)) return true;
          }
          return false;
        };
        const ownHost = config.url ? new URL(config.url).host : null;
        const broken = [];
        const walk = async (d) => {
          for (const e of await readdir(d, { withFileTypes: true })) {
            const p = join(d, e.name);
            if (e.isDirectory()) await walk(p);
            else if (e.name.endsWith('.html')) {
              const html = await readFile(p, 'utf8');
              for (const m of html.matchAll(/(?:href|src)="([^"]+)"/g)) {
                let href = m[1];
                if (/^(#|mailto:|tel:|data:|javascript:)/.test(href)) continue;
                if (/^https?:\/\//.test(href)) {
                  const u = new URL(href);
                  if (u.host !== ownHost) continue; // external: not this check
                  href = u.pathname;
                }
                if (!href.startsWith('/') || href.startsWith('//')) continue;
                const target = decodeURIComponent(href.split(/[#?]/)[0]);
                if (target && !(await exists(target))) {
                  broken.push(`${href}  (in ${p.slice(root.length)})`);
                }
              }
            }
          }
        };
        await walk(root);
        if (broken.length) {
          const msg = `Broken links within this site: ${broken.length} broken internal link(s):\n  ${[...new Set(broken)].join('\n  ')}`;
          if (config.brokenLinksWithinThisSite === 'warn') logger.warn(msg);
          else throw new Error(msg);
        }
      },
    },
  };
}

