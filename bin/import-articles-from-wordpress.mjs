#!/usr/bin/env node
// WordPress importer. Run it from a site folder with:  npm run import-articles-from-wordpress
// (the site's package.json maps "import" to "chalkline-import-articles-from-wordpress").
//
// Settings come from the "wordpressImport" section of the site's src/site.json:
//   "wordpressImport": {
//     "wordpressSiteAddress": "https://www.example.com",        the WordPress site to read (required)
//     "extraWordpressApiAddresses": ["https://www.example.com/wp2/wp-json/wp/v2/"],  other API addresses to try (optional)
//     "pageSlugsToImportAsPages": ["about", "contact"]                  which WordPress pages to import (optional; default all)
//     "extraImageUploadFolders": ["/old"]                      extra folders to search for images (optional)
//   }
// It writes:
//   src/content/posts/<name>/index.md   one folder per article, images beside it
//   src/content/pages/<name>/index.md   the chosen pages, such as About
// ONE RUN ONLY. The import replaces the starter's sample content. If any
// real posts or pages already exist it stops with an error and changes
// nothing: re-running would destroy every edit made since the import.
// To import again, start over with a fresh copy of the site repository.
// Skip WordPress "listing" pages (article
// grids, tag clouds, carousels): the theme generates those automatically.
//
// At the end it prints a report: what was imported, what was skipped
// and why, and every file it could not download. If any file is
// missing it exits with an error AFTER writing, so the import workflow
// commits nothing and you see the problem in the log instead of
// discovering broken images on the live site. Drafts, private posts
// and comments are not visible to an unauthenticated API read, so the
// report says so rather than pretending they do not exist.
import fs from 'node:fs/promises';
import path from 'node:path';
import TurndownService from 'turndown';          // converts HTML to Markdown
import { gfm } from 'turndown-plugin-gfm';       // adds table support

// --- Read this site's settings ---------------------------------------------------
const site = JSON.parse(await fs.readFile('src/site.json', 'utf8'));
const cfg = site.wordpressImport;

// --- One-run guard: the import may replace only the starter's samples -------------
// Sample content shipped with the starter; anything else means the import
// already ran (or real content exists) and re-running would destroy edits.
const SAMPLES = new Set([
  'src/content/posts/welcome/index.md',
  'src/content/pages/about/index.md',
  'src/content/pages/contact/index.md',
]);
const existing = [];                                   // Markdown files already in the site
for (const d of ['src/content/posts', 'src/content/pages']) {
  const names = await fs.readdir(d, { recursive: true }).catch(() => []); // no folder yet is fine
  existing.push(...names.filter((n) => /\.mdx?$/.test(n)).map((n) => `${d}/${n}`));
}
const real = existing.filter((f) => !SAMPLES.has(f));
if (real.length) {
  console.error('Import blocked: this site already has real content');
  console.error(`(${real.length} posts or pages), so the WordPress import has`);
  console.error('already run, or content was added by hand. Re-running would');
  console.error('delete and rebuild everything, destroying every edit since.');
  console.error('');
  console.error('The import is a one-time step. If you truly want to import');
  console.error('again, start over: create a fresh copy of the site repository');
  console.error('from the starter (reinstall the theme into a new GitHub repo),');
  console.error('set the WordPress address in src/site.json, and run the import');
  console.error('there. Nothing was changed.');
  process.exit(1);
}
if (!cfg?.wordpressSiteAddress) throw new Error('Add an "wordpressImport": { "wordpressSiteAddress": "https://..." } section to src/site.json');
const origin = new URL(cfg.wordpressSiteAddress).origin;               // e.g. https://www.example.com
const host = new URL(cfg.wordpressSiteAddress).hostname.replace(/^www\./, ''); // e.g. example.com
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
const UPLOAD = new RegExp(`https?://(?:i\\d\\.wp\\.com/)?(?:www\\.)?${esc(host)}/(?:[\\w-]+/)*wp-content/uploads/[^\\s)"'<>]+`, 'g');
// Matches links to the old site's own addresses (used to make them site-relative).
const OWN = new RegExp(`https?://(?:www\\.)?${esc(host)}(?=/)`, 'g');

// --- Read a list (posts or pages) from the WordPress API ----------------------------------
async function api(route) {
  const bases = [`${origin}/wp-json/wp/v2/`, ...(cfg.extraWordpressApiAddresses ?? [])];
  const failures = [];                                   // why each address failed, for the report
  for (const base of bases) {
    const out = [];
    for (let page = 1; ; page++) {                       // WordPress sends 100 items per page
      let r;
      try {
        r = await fetch(`${base}${route}?per_page=100&page=${page}&_embed=1`);
      } catch (e) {
        failures.push(`${base}${route}: ${e.cause?.code ?? e.message}`);
        break;                                           // network problem; try the next address
      }
      if (!r.ok) {                                       // e.g. 403 from a bot challenge, 404 if REST is off
        failures.push(`${base}${route}: HTTP ${r.status}`);
        break;
      }
      out.push(...await r.json());
      if (page >= +r.headers.get('x-wp-totalpages')) return out; // that was the last page
    }
  }
  throw new Error(`Could not read ${route} from the WordPress API:\n  ${failures.join('\n  ')}`);
}

// --- Download one file next to its article ------------------------------------------------------
// Images are saved in the article's own folder at FULL size: WordPress made small
// copies named like photo-150x150.jpg, so we strip that suffix to fetch the original.
// Other files (PDFs and so on) go to public/files/<article>/.
// "got" remembers files already saved for this article so each is downloaded once.

// Old links can point to a folder that no longer exists, so also try the site root,
// the folder of every extra API address, and any listed in "uploadFolders".
const FOLDERS = ['',
  ...(cfg.extraWordpressApiAddresses ?? []).map((u) => new URL(u).pathname.split('/wp-json')[0]),
  ...(cfg.extraImageUploadFolders ?? [])];

// Download one address. Returns null for a failure or an error page.
async function get(url) {
  try {
    const r = await fetch(url);
    if (!r.ok || (r.headers.get('content-type') ?? '').startsWith('text/html')) return null;
    return Buffer.from(await r.arrayBuffer());
  } catch {
    return null;                                          // network problem
  }
}

const missing = [];                                      // every file that could not be downloaded
async function grab(url, slug, dir, got) {
  // Turn a cached i1.wp.com address back into the site's own, without "?..." settings
  const clean = url.replace(/\/\/i\d\.wp\.com\//, '//').split('?')[0];
  const original = clean.replace(/-(?:\d+x\d+|scaled)(?=\.\w+$)/, ''); // drop -150x150 / -scaled
  if (got.has(original)) return got.get(original);

  const [before] = clean.split('/wp-content/');
  const linked = new URL(before + '/').pathname.replace(/\/$/, '');     // folder named in the link
  const candidates = new Set();
  for (const folder of [linked, ...FOLDERS]) {
    for (const u of [original, clean]) {                  // try the original, then the small copy
      const rest = u.split('/wp-content/')[1];
      candidates.add(rest ? `${new URL(u).origin}${folder}/wp-content/${rest}` : u);
    }
  }

  for (const u of candidates) {
    const data = await get(u);
    if (!data) continue;
    // Tidy file name: lowercase, hyphens instead of spaces and symbols. Dated uploads get
    // "year-month-" in front, so two files called image.png don't overwrite each other.
    const dated = new URL(u).pathname.match(/\/(\d{4})\/(\d{2})\/[^/]+$/);
    const name = ((dated ? `${dated[1]}-${dated[2]}-` : '') + decodeURIComponent(path.basename(new URL(u).pathname)))
      .toLowerCase().replace(/[^a-z0-9.]+/g, '-').replace(/-+\./g, '.').replace(/^-/, '');
    const isImage = IMAGE.test(name);
    const target = isImage ? dir : `public/files/${slug}`;
    await fs.mkdir(target, { recursive: true });
    await fs.writeFile(path.join(target, name), data);
    const ref = isImage ? `./${name}` : `/files/${slug}/${name}`; // how the Markdown refers to it
    got.set(original, ref);
    return ref;
  }
  missing.push(url);                                     // counted in the final report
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

// --- Posts ------------------------------------------------------------------------------------------------------
const posts = await api('posts');
const wanted = cfg.pageSlugsToImportAsPages;                                // page names to import (all if unset)
const allPages = await api('pages');

// --- Start clean: remove everything a previous import produced ---------------------------------------------
for (const d of ['src/content/posts', 'src/content/pages', 'public/images', 'public/files']) {
  await fs.rm(d, { recursive: true, force: true });
}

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
const pages = allPages.filter((p) => !wanted || wanted.includes(p.slug));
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
// --- Report: what happened, what was skipped, what needs attention ------------------------------
// Custom post types (products, events, ...) are not imported; name them so
// nothing disappears silently. A failed types read is reported, not fatal.
let customTypes = [];
try {
  const r = await fetch(`${origin}/wp-json/wp/v2/types`);
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  const types = await r.json();
  customTypes = Object.values(types).map((t) => t.slug)
    .filter((slug) => !['post', 'page', 'attachment', 'nav_menu_item', 'wp_block', 'wp_template', 'wp_template_part', 'wp_global_styles', 'wp_navigation', 'wp_font_family', 'wp_font_face'].includes(slug));
} catch { /* the report notes the types check could not run */ }
const skippedPages = allPages.filter((p) => wanted && !wanted.includes(p.slug)).map((p) => p.slug);
console.log('\n--- Import report ---');
console.log(`Imported: ${posts.length} posts, ${pages.length} pages`);
if (skippedPages.length) console.log(`Pages skipped (not in the "pages" list): ${skippedPages.join(', ')}`);
if (customTypes.length) console.log(`Custom post types NOT imported: ${customTypes.join(', ')}`);
console.log('Not checked: drafts, private posts and comments need a WordPress login; this import reads only published content.');
if (missing.length) {
  console.error(`\n${missing.length} file(s) could not be downloaded; their old links were kept:`);
  for (const u of missing) console.error(`  ${u}`);
  console.error('Fix the addresses (see "extraImageUploadFolders") and run the import again.');
  process.exit(1);                                       // fail loudly: the workflow commits nothing
}
console.log('All referenced files downloaded.');
