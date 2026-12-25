// Small helpers shared by the theme's pages. Settings come from the site's site.json.
import { getCollection } from 'astro:content';
import site from 'virtual:chalkline-config';

// "Technology & business" becomes the web-safe "technology-business".
export const slug = (s) =>
  s.toLowerCase().replace(/&/g, ' ').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

// Tags typed as "#privacy" in WordPress are shown and grouped as "privacy".
export const tagName = (t) => t.replace(/^#+\s*/, '');

// Formats a date for display, for example "Aug 22, 2024".
export const day = (d) => d.toLocaleDateString('en-US', { dateStyle: 'medium', timeZone: 'UTC' });

// Joins pieces into a site address with leading and trailing slashes:
// addr('post/category', 'security') gives '/post/category/security/'. No pieces gives '/'.
export const addr = (...parts) => {
  const s = parts.flatMap((x) => String(x ?? '').split('/')).filter(Boolean).join('/');
  return s ? `/${s}/` : '/';
};

// The address of each kind of page, built from the routes in site.json.
const r = site.routes;
export const urlFor = {
  post: (id) => addr(r.posts, id),
  category: (name) => addr(r.categories, slug(name)),
  tag: (name) => addr(r.tags, slug(name)),
  tagCloud: () => addr(r.tagCloud),
  archive: () => addr(r.archive),
};

// All posts, newest first. Drafts are hidden from the live site but shown
// while previewing locally (dev mode).
export const allPosts = async () =>
  (await getCollection('posts', (p) => import.meta.env.DEV || !p.data.draft))
    .sort((a, b) => +b.data.date - +a.data.date);

// The words of an article with the Markdown stripped out: no code blocks,
// no image links, no HTML tags. Used for read time and the search index.
export const plainText = (md = '') => md
  .replace(/```[\s\S]*?```/g, ' ')            // drop fenced code blocks
  .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')     // drop images
  .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')   // links keep their text
  .replace(/<[^>]+>/g, ' ')                    // drop HTML tags
  .replace(/[#>*_`~|]/g, ' ');                 // drop Markdown punctuation

// How long an article takes to read, in whole minutes (200 words a
// minute, never less than 1). Counted at build time from the body text.
export const readMinutes = (p) =>
  Math.max(1, Math.round(plainText(p.body).split(/\s+/).filter(Boolean).length / 200));


// The small summary object the Card component displays.
export const toCard = (p) => ({
  title: p.data.title,
  description: p.data.description,
  date: day(p.data.date),
  minutes: readMinutes(p),
  url: urlFor.post(p.id),
  image: p.data.image,
});

