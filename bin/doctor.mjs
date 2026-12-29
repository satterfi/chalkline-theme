#!/usr/bin/env node
// Chalkline doctor: checks a site's setup and prints what is wrong in
// plain language. Run from the site folder:  npm run doctor
//   chalkline-doctor --strict   warnings fail too (doctorCheck: "fail")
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
  for (const key of ['externalLinkArrow', 'showCounts', 'showReadTime', 'showRelated', 'showPrevNext'])
    if (key in siteJson && typeof siteJson[key] !== 'boolean')
      warn.push(`site.json "${key}" should be true or false, not ${JSON.stringify(siteJson[key])}.`);
  if ('doctorCheck' in siteJson && !['warn', 'fail', 'off'].includes(siteJson.doctorCheck))
    warn.push(`site.json "doctorCheck" should be "warn", "fail" or "off", not ${JSON.stringify(siteJson.doctorCheck)}.`);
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

for (const wf of ['build-check.yml', 'external-links.yml', 'import.yml', 'site-checks.yml'])
  if (!(await exists(`.github/workflows/${wf}`))) warn.push(`.github/workflows/${wf} missing. Upload it from the theme starter/.github/workflows/ folder.`);
// Managed workflows out of date vs the pinned theme: warn.
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const starterWf = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'starter', '.github', 'workflows');
for (const wf of await fs.readdir(starterWf).catch(() => [])) {
  const fresh = await read(path.join(starterWf, wf));
  const current = await read(`.github/workflows/${wf}`);
  if (current && current !== fresh)
    warn.push(`.github/workflows/${wf} differs from the pinned theme. Upload the new copy from the theme starter/.github/workflows/ folder.`);
}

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
// In GitHub Actions, warnings also become annotations on the run,
// visible without opening the log.
if (process.env.GITHUB_ACTIONS) {
  for (const line of warn) console.log(`::warning title=Chalkline doctor::${line}`);
  for (const line of bad) console.log(`::error title=Chalkline doctor::${line}`);
}
console.log(`\n${ok.length} ok, ${warn.length} warnings, ${bad.length} to fix.`);
// --strict: warnings fail too. Build check uses it when site.json
// doctorCheck is "fail". Default: only FIX items fail.
if (bad.length || (process.argv.includes('--strict') && warn.length)) process.exit(1);
