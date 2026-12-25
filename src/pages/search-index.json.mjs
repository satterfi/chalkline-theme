// search-index.json.mjs: the full text of every article, at
// /search-index.json. Injected by the theme integration; sites do not
// create this file. The filter box (src/components/Filter.astro)
// downloads it when a visitor starts typing, so listing pages can match
// words anywhere in an article, not just on its card.
import { allPosts, plainText, urlFor } from '../lib.mjs';

export async function GET() {
  const posts = await allPosts();
  const rows = posts.map((p) => ({
    url: urlFor.post(p.id),
    title: p.data.title,
    // Title, summary, categories, tags and the whole article body,
    // lowercased once here so the browser only lowercases what is typed.
    text: [
      p.data.title,
      p.data.description,
      ...p.data.categories,
      ...p.data.tags,
      plainText(p.body),
    ].join(' ').toLowerCase(),
  }));
  return new Response(JSON.stringify(rows), {
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  });
}
