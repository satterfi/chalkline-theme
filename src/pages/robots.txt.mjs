// robots.txt.mjs: tells search engines they may index everything and where
// the sitemap lives, at /robots.txt. Injected by the theme integration.
import site from 'virtual:chalkline-config';

export function GET() {
  const body = `User-agent: *
Allow: /

Sitemap: ${new URL('/sitemap.xml', site.url).href}
`;
  return new Response(body, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
}
