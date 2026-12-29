#!/usr/bin/env node
// chalkline-external-links: check EXTERNAL links (outlinks) in article/page
// content and site.json menus. Internal links are checked separately,
// at build time, by the theme integration (internalLinkCheck).
//
//   chalkline-external-links            report only; always exits 0 (warnings)
//   chalkline-external-links --strict   exit 1 if any link is confirmed dead
//
// Results are classified honestly:
//   dead        404 or 410: the page is gone, fix or remove the link
//   moved       redirects to a different address: consider updating
//   unverified  403/429/timeout/network error: the checker was blocked
//               or the site was unreachable; a human may still get in.
//               Never treated as dead.
// Set "externalLinkCheck": "off" in src/site.json to disable.
import fs from 'node:fs/promises';
import path from 'node:path';

const strict = process.argv.includes('--strict');
const site = JSON.parse(await fs.readFile('src/site.json', 'utf8'));
if (site.externalLinkCheck === 'off') {
  console.log('externalLinkCheck is "off" in src/site.json; skipping.');
  process.exit(0);
}
const ownHost = site.url ? new URL(site.url).host : null;

// Collect external URLs from content and menus, remembering where each appears.
const found = new Map(); // url -> Set of sources
const add = (url, source) => {
  try {
    const u = new URL(url);
    if (!/^https?:$/.test(u.protocol) || u.host === ownHost) return;
    if (!found.has(url)) found.set(url, new Set());
    found.get(url).add(source);
  } catch { /* not a URL */ }
};
async function scan(dir) {
  for (const e of await fs.readdir(dir, { withFileTypes: true }).catch(() => [])) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) await scan(p);
    else if (e.name.endsWith('.md')) {
      const text = await fs.readFile(p, 'utf8');
      for (const m of text.matchAll(/\]\((https?:\/\/[^)\s]+)\)|href="(https?:\/\/[^"]+)"/g)) {
        add(m[1] ?? m[2], p);
      }
    }
  }
}
await scan('src/content');
for (const n of site.nav ?? []) add(n.href, 'site.json nav');
for (const l of site.footer?.links ?? []) add(l.href, 'site.json footer');

console.log(`Checking ${found.size} external link(s)...`);
const results = { dead: [], moved: [], unverified: [], ok: 0 };
const queue = [...found.keys()];
async function check(url) {
  const attempt = async (method) => fetch(url, {
    method, redirect: 'follow', signal: AbortSignal.timeout(10000),
    headers: { 'user-agent': 'chalkline-external-links (link checker)' },
  });
  try {
    let res = await attempt('HEAD').catch(() => null);
    if (!res || [403, 405, 501].includes(res.status)) res = await attempt('GET');
    if (res.status === 404 || res.status === 410) results.dead.push([url, res.status]);
    else if ([401, 403, 429].includes(res.status) || res.status >= 500) results.unverified.push([url, res.status]);
    else if (res.url && res.url !== url) results.moved.push([url, res.url]);
    else results.ok++;
  } catch (e) {
    results.unverified.push([url, e.cause?.code ?? e.name]);
  }
}
await Promise.all(Array.from({ length: 5 }, async () => {
  while (queue.length) await check(queue.shift());
}));

const show = (label, list) => {
  if (!list.length) return;
  console.log(`\n${label} (${list.length}):`);
  for (const [url, detail] of list) {
    console.log(`  ${url}  [${detail}]  in: ${[...found.get(url)].join(', ')}`);
  }
};
show('DEAD - fix or remove', results.dead);
show('MOVED - consider updating', results.moved);
show('UNVERIFIED - blocked or unreachable, may work for humans', results.unverified);
console.log(`\nOK: ${results.ok}, dead: ${results.dead.length}, moved: ${results.moved.length}, unverified: ${results.unverified.length}`);
if (strict && results.dead.length) process.exit(1);
