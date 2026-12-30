// Works out every address the site should have, and the data each page needs.
// Called by pages/router.astro. Adding a new kind of page means adding it here
// and a matching view in src/components/.
import { getCollection } from 'astro:content';
import site from 'virtual:chalkline-config';
import { allPosts, addr, slug, tagName, urlFor, toCard } from './lib.mjs';

// Counts how many posts use each category (or tag). Names that differ only by
// capitals or punctuation are treated as one, so "Computer Security" and
// "Computer security" cannot create two clashing pages.
function countNames(posts, field) {
  const clean = field === 'tags' ? tagName : (n) => n; // strip a leading # from tags
  const found = new Map();
  for (const p of posts) {
    for (const raw of p.data[field]) {
      const name = clean(raw);
      const key = slug(name);
      if (!key) continue;
      const hit = found.get(key) ?? { name, count: 0, posts: [] };
      hit.count += 1; hit.posts.push(p);
      found.set(key, hit);
    }
  }
  return [...found.values()].sort((a, b) => a.name.localeCompare(b.name));
}

// Gives each tag a size weight from 0 (smallest) to 1 (biggest), on a log scale
// so one very popular tag does not shrink all the others to the same size.
function withWeights(list) {
  const counts = list.map((t) => t.count);
  const lo = Math.log(Math.min(...counts, 1)), hi = Math.log(Math.max(...counts, 1));
  return list.map((t) => ({
    name: t.name, count: t.count, url: urlFor.tag(t.name),
    weight: hi === lo ? 0.5 : (Math.log(t.count) - lo) / (hi - lo),
  }));
}

// Picks n random items (used for the carousel when its order is "random").
function sample(list, n) {
  const copy = [...list];
  for (let i = copy.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [copy[i], copy[j]] = [copy[j], copy[i]]; }
  return copy.slice(0, n);
}

export async function collectPages() {
  const r = site.routes;
  const posts = await allPosts();
  const pages = await getCollection('pages');
  const categories = countNames(posts, 'categories');
  const tags = countNames(posts, 'tags');
  const out = new Map();            // address -> { kind, ...data }
  const owners = new Map();         // address -> what claimed it (for clear error messages)
  const add = (url, what, props) => {
    if (out.has(url)) throw new Error(`Two pages want the address ${url}: ${owners.get(url)} and ${what}. Rename one of them.`);
    out.set(url, props); owners.set(url, what);
  };

// Topic chips (categories) used on several pages. The count is the
// number of articles in the category; components show it when the
// site's showArticleCountsBesideTopics setting is true.
const topics = categories.map((c) => ({
  name: c.name,
  count: c.count,
  url: urlFor.category(c.name),
}));


  
  // Home page: a post marked featured goes first, otherwise the newest.
  const lead = posts.find((p) => p.data.featured);
  const ordered = lead ? [lead, ...posts.filter((p) => p !== lead)] : posts;
  const weighted = withWeights(tags);
  const h = site.home;

  
  // Carousel: any article except the featured one, newest or randomly chosen.
  
    // Carousel: only articles that are not already the featured card or in Latest.
  const pool = ordered.slice(1 + site.latestArticleCountOnHomePage);


  
  const carouselPosts = h.carousel.order === 'random' ? sample(pool, h.carousel.count) : pool.slice(0, h.carousel.count);
  // Home tag cloud: the most used tags, shown alphabetically.
  const homeTags = [...weighted].sort((a, b) => b.count - a.count).slice(0, h.tagCloud.count)
    .sort((a, b) => a.name.localeCompare(b.name));
  add('/', 'the home page', {
    kind: 'home', topics,
    sections: h.sections,
    carousel: { title: h.carousel.title, order: h.carousel.order, cards: carouselPosts.map(toCard) },
    cloud: { title: h.tagCloud.title, tags: homeTags },
    posts: ordered.slice(0, 1 + site.latestArticleCountOnHomePage).map(toCard),
    moreUrl: r.archive ? urlFor.archive() : null,
    tagsUrl: r.tagCloud && tags.length ? urlFor.tagCloud() : null,
  });

  // One page per article.
  for (const p of posts) add(urlFor.post(p.id), `the post "${p.id}"`, { kind: 'post', entry: p });
  // One page per plain page (About, Contact, ...), at /<name>/.
  for (const p of pages) add(addr(p.id), `the page "${p.id}"`, { kind: 'page', entry: p });
  // One page per category and per tag.
  for (const c of categories) add(urlFor.category(c.name), `the category "${c.name}"`, { kind: 'list', title: c.name, cards: c.posts.map(toCard), filterable: true });
  for (const t of tags) add(urlFor.tag(t.name), `the tag "${t.name}"`, { kind: 'list', title: `#${t.name}`, cards: t.posts.map(toCard), filterable: true });

  // The all-articles page, with a filter box and the topic chips.
  if (r.archive) add(urlFor.archive(), 'the articles page', {
    kind: 'list', title: site.archive.title, intro: site.archive.intro,
    cards: posts.map(toCard), chips: topics, filterable: true,
  });

  // The tag cloud: each tag's size grows with the number of articles using it.
  if (r.tagCloud) {
    add(urlFor.tagCloud(), 'the tag cloud page', {
      kind: 'cloud', title: site.tagCloud.title, intro: site.tagCloud.intro, topics,
      tags: weighted,
    });
  }

  // Astro wants each address as a "path" parameter without the outer slashes.
  return [...out.entries()].map(([url, props]) => ({
    params: { path: url === '/' ? undefined : url.slice(1, -1) },
    props,
  }));
}
