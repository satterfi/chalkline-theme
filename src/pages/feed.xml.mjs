// feed.xml.mjs: RSS feed of the newest articles, at /feed.xml.
// Injected by the theme integration (src/integration.mjs); sites do not
// create this file. WordPress served the feed at /feed/; the integration
// generates a _redirects 301 from /feed to /feed.xml at build time.

import site from 'virtual:chalkline-config';
import { allPosts, urlFor } from '../lib.mjs';

// XML cannot contain raw &, < or > in text.
const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

export async function GET() {
  const posts = (await allPosts()).slice(0, 20); // newest 20 articles
  const items = posts.map((p) => {
    const link = new URL(urlFor.post(p.id), site.url).href;
    return `    <item>
      <title>${esc(p.data.title)}</title>
      <link>${link}</link>
      <guid>${link}</guid>
      <pubDate>${p.data.date.toUTCString()}</pubDate>
      <description>${esc(p.data.description)}</description>
    </item>`;
  }).join('\n');
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0">
  <channel>
    <title>${esc(site.name)}</title>
    <link>${site.url}</link>
    <description>${esc(site.intro)}</description>
${items}
  </channel>
</rss>
`;
  return new Response(xml, { headers: { 'Content-Type': 'application/rss+xml; charset=utf-8' } });
}
