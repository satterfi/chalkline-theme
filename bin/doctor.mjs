#!/usr/bin/env node
// Chalkline doctor: checks a site's setup and prints what is wrong in
// plain language. Run from the site folder:  npm run doctor
// Checks: site.json options documented, theme pin, npm scripts,
// workflows present, web-editor config, sample content left behind.
import fs from 'node:fs/promises';

const ok = [], warn = [], bad = [];
const exists = async (p) => !!(await fs.stat(p).catch(() => null));
const read = async (p) => fs.readFile(p, 'utf8').catch(() => null);

const siteJson = JSON.parse((await read('src/site.json')) ?? 'null');
if (!siteJson) bad.push('src/site.json missing or not valid JSON.');
else {
  for (const key of ['url', 'name', 'look', 'nav', 'externalLinkArrow', 'internalLinkCheck', 'externalLinkCheck', 'showRelated', 'showPrevNext'])
    if (!(key in siteJson)) warn.push(`site.json has no "${key}" option written down (the theme default applies, but nobody can see it).`);
  if (siteJson.url?.includes('example.com')) bad.push('site.json url still says example.com.');
  if (['mark', 'miami', 'navy', 'teal'].includes(siteJson.look))
    warn.push(`site.json look "${siteJson.look}" is an old name; use professional, warm or accessible.`);
  const nav = JSON.stringify(siteJson.nav ?? []);
  if (nav.includes('↗')) warn.push('A menu label contains ↗; the theme adds the arrow itself (externalLinkArrow).');
}

const pkg = JSON.parse((await read('package.json')) ?? '{}');
const pin = pkg.dependencies?.['chalkline-theme'] ?? '';
if (!pin) bad.push('package.json has no chalkline-theme dependency.');
else if (!/#v\d+\.\d+\.\d+$/.test(pin)) warn.push(`Theme pin "${pin}" is not a version tag like #v3.10.0; builds may change under you.`);
else ok.push(`Theme pinned to ${pin.split('#')[1]}.`);
for (const script of ['build', 'import', 'images', 'external-links', 'doctor'])
  if (!pkg.scripts?.[script]) warn.push(`package.json has no "${script}" script.`);

for (const wf of ['build-check.yml', 'external-links.yml', 'import.yml'])
  if (!(await exists(`.github/workflows/${wf}`))) warn.push(`.github/workflows/${wf} missing.`);

const admin = await read('public/admin/config.yml');
if (!admin) warn.push('No web editor config (public/admin/config.yml). Fine if you never use /admin/.');
else {
  if (!/^media_folder:/m.test(admin)) bad.push('public/admin/config.yml has no top-level media_folder; the editor will refuse to load.');
  if (admin.includes('YOUR-GITHUB-NAME')) bad.push('public/admin/config.yml still says YOUR-GITHUB-NAME.');
}

if (await exists('src/content/posts/welcome/index.md'))
  warn.push('Starter sample article "welcome" is still there. Delete it when you have your own articles.');

for (const line of ok) console.log(`OK    ${line}`);
for (const line of warn) console.log(`WARN  ${line}`);
for (const line of bad) console.log(`FIX   ${line}`);
console.log(`\n${ok.length} ok, ${warn.length} warnings, ${bad.length} to fix.`);
if (bad.length) process.exit(1);
