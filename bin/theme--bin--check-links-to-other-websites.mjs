#!/usr/bin/env node
// Check links to other websites in articles, pages, and menus.
//   (no flag)   report only; changes nothing; exits 0
//   --fix       update moved links, unlink dead links (words stay),
//               never touch unverified links. Refuses to run on the
//               production branch (site.json "productionBranch").
//   --branch <name>   branch this run is on (workflow passes it)
//   --strict    exit 1 if any link is confirmed dead
//   --results <file.json>  use saved check results instead of the
//               network (testing); format: {url: {status, finalUrl}}
// Writes link-report.md and link-report.csv for download, and a
// plain-language summary first. Links within this site are checked
// at build time instead (brokenLinksWithinThisSite).
import fs from 'node:fs/promises';
import path from 'node:path';

const args = process.argv.slice(2);
const fix = args.includes('--fix');
const strict = args.includes('--strict');
const branch = args.includes('--branch') ? args[args.indexOf('--branch') + 1] : (process.env.GITHUB_REF_NAME ?? '');
const resultsFile = args.includes('--results') ? args[args.indexOf('--results') + 1] : null;
const site = JSON.parse(await fs.readFile('src/site.json', 'utf8'));
const productionBranch = site.productionBranch ?? 'main';

if (fix && branch === productionBranch) {
  console.error(`Refusing to fix links on the production branch "${productionBranch}".`);
  console.error('Fix mode commits changes, so run it on a non-production branch, review the diff, then merge by pull request.');
  console.error('Report mode is read-only and may run on any branch.');
  process.exit(1);
}
if (site.checkLinksToOtherWebsites === 'off') {
  console.log('checkLinksToOtherWebsites is "off" in src/site.json; skipping.');
  process.exit(0);
}
const ownHost = site.url ? new URL(site.url).host : null;

// Collect links with article title + link text, not just file paths.
const found = new Map(); // url -> [{title, text, file}]
const add = (url, where) => {
  try {
    const u = new URL(url);
    if (!/^https?:$/.test(u.protocol) || u.host === ownHost) return;
    if (!found.has(url)) found.set(url, []);
    found.get(url).push(where);
  } catch { /* not a URL */ }
};
async function scan(dir) {
  for (const e of await fs.readdir(dir, { withFileTypes: true }).catch(() => [])) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) await scan(p);
    else if (e.name.endsWith('.md')) {
      const text = await fs.readFile(p, 'utf8');
      const title = (text.match(/^title:\s*"?([^"\n]+)"?/m) ?? [])[1] ?? p;
      for (const m of text.matchAll(/\[([^\]]*)\]\((https?:\/\/[^)\s]+)\)/g)) add(m[2], { title, text: m[1] || m[2], file: p });
      for (const m of text.matchAll(/<a[^>]+href="(https?:\/\/[^"]+)"[^>]*>([^<]*)<\/a>/g)) add(m[1], { title, text: m[2] || m[1], file: p });
    }
  }
}
await scan('src/content');
for (const n of site.nav ?? []) add(n.href, { title: 'Header menu', text: n.label, file: 'src/site.json' });
for (const l of site.footer?.links ?? []) add(l.href, { title: 'Footer', text: l.label, file: 'src/site.json' });

const STATUS_WORDS = {
  401: '401 — the site demands a login from automated checkers',
  403: '403 — the site blocks automated checkers; people may still get in',
  404: '404 — page not found; the page is gone',
  410: '410 — page permanently removed',
  429: '429 — the site told the checker to slow down',
};
const statusWords = (s) => STATUS_WORDS[s] ?? (typeof s === 'number' && s >= 500 ? `${s} — the other site had a server error` : `${s} — could not be verified`);
const isTrivialMove = (from, to) => {
  try {
    const a = new URL(from), b = new URL(to);
    const norm = (u) => `${u.host.replace(/^www\./, '')}${u.pathname.replace(/\/$/, '')}${u.search}`;
    return norm(a) === norm(b);
  } catch { return false; }
};

const saved = resultsFile ? JSON.parse(await fs.readFile(resultsFile, 'utf8')) : null;
const rows = [];
async function check(url) {
  let status, finalUrl = url;
  if (saved) { status = saved[url]?.status ?? 'not checked'; finalUrl = saved[url]?.finalUrl ?? url; }
  else {
    const attempt = (method) => fetch(url, {
      method, redirect: 'follow', signal: AbortSignal.timeout(10000),
      headers: { 'user-agent': 'chalkline-check-links-to-other-websites (link checker)' },
    });
    try {
      let res = await attempt('HEAD').catch(() => null);
      if (!res || [403, 405, 501].includes(res.status)) res = await attempt('GET');
      status = res.status; finalUrl = res.url || url;
    } catch (e) { status = e.cause?.code ?? e.name; }
  }
  let kind = 'ok';
  if (status === 404 || status === 410) kind = 'dead';
  else if ([401, 403, 429].includes(status) || (typeof status === 'number' && status >= 500) || typeof status !== 'number') kind = 'unverified';
  else if (finalUrl !== url) kind = isTrivialMove(url, finalUrl) ? 'trivial-move' : 'moved';
  rows.push({ url, status, finalUrl, kind, where: found.get(url) });
}
const queue = [...found.keys()];
await Promise.all(Array.from({ length: 5 }, async () => { while (queue.length) await check(queue.shift()); }));
rows.sort((a, b) => a.url.localeCompare(b.url));
const by = (k) => rows.filter((r) => r.kind === k);
const dead = by('dead'), moved = by('moved'), trivial = by('trivial-move'), unverified = by('unverified'), okCount = by('ok').length;

const describe = (r) => {
  const places = r.where.map((w) => `“${w.text}” in ${w.title} (${w.file})`).join('; ');
  return { places };
};
const md = [];
md.push('# Links to other websites', '');
md.push(`Checked ${rows.length} links: ${okCount} fine, ${dead.length} dead, ${moved.length} moved, ${trivial.length} trivial redirects (http→https, www, or trailing slash), ${unverified.length} could not be verified (usually the other site blocks checkers).`, '');
md.push(fix
  ? 'Fix mode: moved links were updated and dead links unlinked in the working branch. Review the diff before merging. Unverified links were not touched.'
  : 'Report only: nothing was changed. Fix mode on a non-production branch would update the moved links and unlink the dead ones; unverified links are never touched.', '');
const section = (title, list, render) => {
  if (!list.length) return;
  md.push(`## ${title} (${list.length})`, '');
  for (const r of list) md.push(...render(r), '');
};
section('Action needed — dead links', dead, (r) => [
  `- ${describe(r).places}`,
  `  - Old address: ${r.url}`,
  `  - Result: ${statusWords(r.status)}. Fix mode unlinks it and keeps the words.`,
]);
section('Automatically fixable — moved links', moved, (r) => [
  `- ${describe(r).places}`,
  `  - Old address: ${r.url}`,
  `  - New address: ${r.finalUrl}`,
  '  - Check the new page is still the material you meant to link to.',
]);
section('Probably fine — trivial redirects', trivial, (r) => [
  `- ${describe(r).places}`,
  `  - ${r.url} → ${r.finalUrl}`,
]);
if (unverified.length) {
  md.push(`## Probably fine — could not be verified (${unverified.length})`, '');
  md.push('These sites blocked the checker or did not answer. That does not mean the link is dead; open one by hand if it matters.', '');
  for (const r of unverified) md.push(`- ${describe(r).places} — ${r.url} (${statusWords(r.status)})`);
  md.push('');
}
await fs.writeFile('link-report.md', md.join('\n'));
const csvCell = (v) => `"${String(v).replaceAll('"', '""')}"`;
const csv = [['result', 'link_text', 'article', 'file', 'old_address', 'new_address', 'status'],
  ...rows.flatMap((r) => r.where.map((w) => [r.kind, w.text, w.title, w.file, r.url, r.finalUrl === r.url ? '' : r.finalUrl, r.status]))];
await fs.writeFile('link-report.csv', csv.map((r) => r.map(csvCell).join(',')).join('\n') + '\n');
if (process.env.GITHUB_STEP_SUMMARY) await fs.appendFile(process.env.GITHUB_STEP_SUMMARY, md.join('\n')).catch(() => {});
console.log(`Checked ${rows.length} links to other websites: ${okCount} fine, ${dead.length} dead, ${moved.length} moved, ${trivial.length} trivial redirects, ${unverified.length} unverified.`);
console.log('Full report: link-report.md and link-report.csv (downloadable artifact in GitHub Actions).');

if (fix && (moved.length || trivial.length || dead.length)) {
  const updates = [...moved, ...trivial];
  const files = new Set([...updates, ...dead].flatMap((r) => r.where.map((w) => w.file)).filter((f) => f.endsWith('.md')));
  let changed = 0;
  for (const file of files) {
    let text = await fs.readFile(file, 'utf8');
    const before = text;
    for (const r of updates) text = text.split(r.url).join(r.finalUrl);
    for (const r of dead) {
      const esc = r.url.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      text = text.replace(new RegExp(`\\[([^\\]]+)\\]\\(${esc}\\)`, 'g'), '$1');
    }
    if (text !== before) { await fs.writeFile(file, text); changed++; }
  }
  console.log(`Fixed: updated ${updates.length} moved, unlinked ${dead.length} dead, in ${changed} file(s). Review the diff before merging.`);
}
if (strict && dead.length) process.exit(1);
