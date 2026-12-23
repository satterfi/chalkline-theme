// sitemap.xml.mjs: list of every page address, at /sitemap.xml, for search
// engines. Injected by the theme integration; sites do not create this file.
// Addresses come from collectPages() so the sitemap always matches the site.
import site from 'virtual:chalkline-config';
import { collectPages } from '../routes.mjs';

export async function GET() {
  const pages = await collectPages();
  const urls = pages.map(({ params, props }) => {
    const path = params.path ? `/${params.path}/` : '/';
    const when = props.entry?.data.updated ?? props.entry?.data.date;
    const lastmod = when ? `\n    <lastmod>${when.toISOString().slice(0, 10)}</lastmod>` : '';
    return `  <url>\n    <loc>${new URL(path, site.url).href}</loc>${lastmod}\n  </url>`;
  }).join('\n');
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls}
</urlset>
`;
  return new Response(xml, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
}
