#!/usr/bin/env node
// WordPress importer. Run it from a site folder with:  npm run import
// (the site's package.json maps "import" to "chalkline-import").
//
// Settings come from the "import" section of the site's src/site.json:
//   "import": {
//     "wordpress": "https://www.example.com",        the WordPress site to read (required)
//     "extraApiBases": ["https://www.example.com/wp2/wp-json/wp/v2/"],  other API addresses to try (optional)
//     "pages": ["about", "contact"]                  which WordPress pages to import (optional; default all)
//   }
// It writes:
//   src/content/posts/<name>/index.md   one folder per article, images beside it
//   src/content/pages/<name>/index.md   the chosen pages, such as About
// WARNING: it deletes and rebuilds all posts and pages, so use it only before
// you begin editing articles in GitHub. Skip WordPress "listing" pages (article
// grids, tag clouds, carousels): the theme generates those automatically.
import fs from 'node:fs/promises';
import path from 'node:path';
import TurndownService from 'turndown';          // converts HTML to Markdown
import { gfm } from 'turndown-plugin-gfm';       // adds table support

// --- Read this site's settings ---------------------------------------------------
const site = JSON.parse(await fs.readFile('src/site.json', 'utf8'));
const cfg = site.import;
if (!cfg?.wordpress) throw new Error('Add an "import": { "wordpress": "https://..." } section to src/site.json');
const origin = new URL(cfg.wordpress).origin;               // e.g. https://www.example.com
const host = new URL(cfg.wordpress).hostname.replace(/^www\./, ''); // e.g. example.com
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');  // makes text safe inside a regex

// --- HTML to Markdown converter settings -------------------------------------------
const td = new TurndownService({ headingStyle: 'atx', codeBlockStyle: 'fenced' });
td.use(gfm);
td.keep(['iframe', 'video']);     // leave embedded videos as they are
td.remove(['script', 'style']);   // never carry scripts across

// --- Small text helpers ---------------------------------------------------------------
// Replaces WordPress HTML codes such as &amp; with the real characters.
const decode = (s) => s.replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n))
  .replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&hellip;/g, '…').replace(/&nbsp;/g, ' ');
// Strips HTML tags and tidies the text (used for titles, summaries, names).
const text = (h) => decode(h.replace(/<[^>]+>/g, '')).replace(/\[…\]/, '…').trim();

const IMAGE = /\.(jpe?g|png|gif|webp|avif|svg)$/i;  // file names that are pictures
// Matches any link to this WordPress site's uploads folder (images and other files).
const UPLOAD = new RegExp(`https?://(?:www\\.)?${esc(host)}/(?:[\\w-]+/)?wp-content/uploads/[^\\s)"'<>]+`, 'g');
// Matches links to the old site's own addresses (used to make them site-relative).
const OWN = new RegExp(`https?://(?:www\\.)?${esc(host)}(?=/)`, 'g');

// --- Read a list (posts or pages) from the WordPress API ----------------------------------
async function api(route) {
  const bases = [`${origin}/wp-json/wp/v2/`, ...(cfg.extraApiBases ?? [])];
  for (const base of bases) {
    const out = [];
    for (let page = 1; ; page++) {                       // WordPress sends 100 items per page
      const r = await fetch(`${base}${route}?per_page=100&page=${page}&_embed=1`);
      if (!r.ok) break;                                  // this address did not work; try the next
      out.push(...await r.json());
      if (page >= +r.headers.get('x-wp-totalpages')) return out; // that was the last page
    }
  }
  throw new Error(`Could not read ${route} from the WordPress API`);
}

// --- Download one file next to its article ------------------------------------------------------
// Images are saved in the article's own folder at FULL size: WordPress made small
// copies named like photo-150x150.jpg, so we strip that suffix to fetch the original.
// Other files (PDFs and so on) go to public/files/<article>/.
// "got" remembers files already saved for this article so each is downloaded once.
async function grab(url, slug, dir, got) {
  const clean = url.split('?')[0];
  const original = clean.replace(/-(?:\d+x\d+|scaled)(?=\.\w+$)/, ''); // drop -150x150 / -scaled
  if (got.has(original)) return got.get(original);
  for (const u of new Set([original, clean])) {          // try the original, then the small copy
    const r = await fetch(u);
    if (!r.ok) continue;
    // Tidy file name: lowercase, hyphens instead of spaces and symbols.
    const name = decodeURIComponent(path.basename(new URL(u).pathname)).toLowerCase()
      .replace(/[^a-z0-9.]+/g, '-').replace(/-+\./g, '.').replace(/^-/, '');
    const isImage = IMAGE.test(name);
    const target = isImage ? dir : `public/files/${slug}`;
    await fs.mkdir(target, { recursive: true });
    await fs.writeFile(path.join(target, name), Buffer.from(await r.arrayBuffer()));
    const ref = isImage ? `./${name}` : `/files/${slug}/${name}`; // how the Markdown refers to it
    got.set(original, ref);
    return ref;
  }
  console.warn('Missing file', url);                      // could not download: keep the old link
  return url;
}

// --- Convert an article body to Markdown and rewire its images -------------------------------------
async function body(html, slug, dir, got) {
  let md = td.turndown(html);
  // Images wrapped in a link to a bigger copy: keep only the image.
  md = md.replace(/\[(!\[[^\]]*\]\([^)]*\))\]\([^)]*wp-content\/uploads[^)]*\)/g, '$1');
  // Download every upload the article mentions and point the Markdown at the local copy.
  const urls = [...new Set(md.match(UPLOAD) ?? [])].sort((a, b) => b.length - a.length);
  for (const u of urls) md = md.replaceAll(u, await grab(u, slug, dir, got));
  // Links to the old site's own posts and pages become site-relative links.
  return md.replace(OWN, '');
}

// --- Write one index.md: the "frontmatter" block between --- lines, then the body ------------------------
async function save(dir, data, md) {
  await fs.mkdir(dir, { recursive: true });
  const head = Object.entries(data).filter(([, v]) => v !== undefined) // skip unset fields
    .map(([k, v]) => `${k}: ${JSON.stringify(v)}`).join('\n');          // JSON quoting is valid YAML
  await fs.writeFile(`${dir}/index.md`, `---\n${head}\n---\n\n${md}\n`);
}

// --- Start clean: remove everything a previous import produced ---------------------------------------------
for (const d of ['src/content/posts', 'src/content/pages', 'public/images', 'public/files']) {
  await fs.rm(d, { recursive: true, force: true });
}

// --- Posts ------------------------------------------------------------------------------------------------------
const posts = await api('posts');
for (const p of posts) {
  const dir = `src/content/posts/${p.slug}`, got = new Map();
  await fs.mkdir(dir, { recursive: true });
  // The featured image (if any) becomes the post's top/card image.
  const feat = p._embedded?.['wp:featuredmedia']?.[0]?.source_url;
  const image = feat && await grab(feat, p.slug, dir, got);
  await save(dir, {
    title: text(p.title.rendered),
    date: p.date.slice(0, 10),
    updated: p.modified.slice(0, 10) !== p.date.slice(0, 10) ? p.modified.slice(0, 10) : undefined,
    description: text(p.excerpt.rendered).slice(0, 220),
    categories: (p._embedded?.['wp:term']?.[0] ?? []).map((c) => text(c.name)), // WordPress categories
    tags: (p._embedded?.['wp:term']?.[1] ?? []).map((c) => text(c.name)),       // WordPress tags
    image,
    imageAlt: image ? p._embedded?.['wp:featuredmedia']?.[0]?.alt_text ?? '' : undefined,
    imageCredit: image ? '' : undefined, // fill in who made the image
    draft: false,
    featured: false,
  }, await body(p.content.rendered, p.slug, dir, got));
}

// --- Pages (About, Contact, ...): only the ones listed in "pages", or all if none listed --------------------------
const wanted = cfg.pages;
const pages = (await api('pages')).filter((p) => !wanted || wanted.includes(p.slug));
for (const p of pages) {
  const dir = `src/content/pages/${p.slug}`;
  await save(dir, { title: text(p.title.rendered) }, await body(p.content.rendered, p.slug, dir, new Map()));
}
// A page listed in "pages" that WordPress does not have gets a placeholder, so menu links work.
for (const slug of wanted ?? []) {
  if (!pages.some((p) => p.slug === slug)) {
    await save(`src/content/pages/${slug}`, { title: slug[0].toUpperCase() + slug.slice(1) }, 'Add content here.');
  }
}
console.log(`Imported ${posts.length} posts and ${pages.length} pages`);
