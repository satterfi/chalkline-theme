#!/usr/bin/env node
// Site setup check: audits src/site.json, package.json, workflow
// stubs, web-editor config, and starter leftovers. Prints a plain
// PASS / WARN / FIX checklist with the exact remedy for each problem.
//   npm run check-site-setup              warnings do not fail
//   npm run check-site-setup -- --strict  warnings fail too
//   --site <folder>                       check another site folder
import fs from 'node:fs/promises';
import path from 'node:path';
import {
  SETTINGS, OLD_SETTING_NAMES, OLD_WORDPRESS_IMPORT_KEYS,
  REQUIRED_WORKFLOW_STUBS, OLD_WORKFLOW_FILES,
  REQUIRED_NPM_SCRIPTS, OLD_NPM_SCRIPTS,
} from './site-settings.mjs';

const args = process.argv.slice(2);
const siteDir = args.includes('--site') ? args[args.indexOf('--site') + 1] : '.';
const strict = args.includes('--strict');
const at = (p) => path.join(siteDir, p);
const read = async (p) => fs.readFile(at(p), 'utf8').catch(() => null);
const exists = async (p) => !!(await fs.stat(at(p)).catch(() => null));
const lines = [];
const pass = (m) => lines.push(['PASS', m]);
const warn = (m) => lines.push(['WARN', m]);
const fix = (m) => lines.push(['FIX', m]);

let site = null;
try { site = JSON.parse(await read('src/site.json')); } catch { /* reported below */ }
if (!site) fix('src/site.json is missing or not valid JSON. Restore it from the starter and fill in your settings.');
else {
  pass('src/site.json is valid JSON.');
  for (const key of Object.keys(site)) {
    if (key.startsWith('_')) continue;
    if (OLD_SETTING_NAMES[key]) fix(`src/site.json uses old v3 setting "${key}". Rename it to "${OLD_SETTING_NAMES[key]}" (keep the same value).`);
    else if (!(key in SETTINGS)) fix(`src/site.json setting "${key}" is not a Chalkline setting. Remove it or fix the spelling; unknown settings do nothing.`);
  }
  for (const [key, spec] of Object.entries(SETTINGS)) {
    if (!(key in site)) {
      if ('default' in spec) warn(`src/site.json does not list "${key}", so the default ${JSON.stringify(spec.default)} applies invisibly. Add "${key}": ${JSON.stringify(spec.default)} with its "_${key}" note.`);
      continue;
    }
    const v = site[key];
    if (spec.type === 'boolean' && typeof v !== 'boolean') fix(`"${key}" must be true or false, not ${JSON.stringify(v)}.`);
    else if (spec.type === 'number' && typeof v !== 'number') fix(`"${key}" must be a number, not ${JSON.stringify(v)}.`);
    else if (spec.type === 'string' && typeof v !== 'string') fix(`"${key}" must be text in double quotes, not ${JSON.stringify(v)}.`);
    else if (spec.type === 'array' && !Array.isArray(v)) fix(`"${key}" must be a list [ ... ].`);
    else if (spec.type === 'object' && (typeof v !== 'object' || v === null || Array.isArray(v))) fix(`"${key}" must be an object { ... }.`);
    else if (spec.type === 'choice' && !spec.choices.includes(v)) fix(`"${key}" must be one of ${spec.choices.map((c) => `"${c}"`).join(', ')}, not ${JSON.stringify(v)}.`);
  }
  if (typeof site.url === 'string' && site.url.includes('example.com')) fix('"url" still says example.com. Put your real public site address.');
  if (['mark', 'miami', 'navy', 'teal'].includes(site.look)) fix(`"look" value "${site.look}" is an old name. Use "professional", "warm", or "accessible".`);
  if (JSON.stringify(site.nav ?? []).includes('↗')) warn('A header menu label contains ↗. Remove it; the theme adds the arrow itself.');
  const wp = site.wordpressImport;
  if (wp && typeof wp === 'object') {
    for (const key of Object.keys(wp)) {
      if (OLD_WORDPRESS_IMPORT_KEYS[key]) fix(`"wordpressImport" uses old key "${key}". Rename it to "${OLD_WORDPRESS_IMPORT_KEYS[key]}".`);
    }
  }
  if (!lines.some(([s, m]) => s === 'FIX' && m.includes('src/site.json'))) pass('Every src/site.json setting is a known v4 setting with a valid value.');
}

let pkg = {};
try { pkg = JSON.parse(await read('package.json')); } catch { fix('package.json is missing or not valid JSON.'); }
const pin = pkg.dependencies?.['chalkline-theme'] ?? '';
const pinMatch = pin.match(/#v(\d+)\.(\d+)\.(\d+)$/);
if (!pin) fix('package.json has no chalkline-theme dependency. Add "chalkline-theme": "github:satterfi/chalkline-theme#v4.0.0".');
else if (!pinMatch) warn(`Theme pin "${pin}" is not a fixed version tag like #v4.0.0; builds can change under you.`);
else if (pinMatch[1] !== '4') fix(`Theme pin is v${pinMatch[1]}.x but the workflow stubs call Chalkline v4. Follow the v4 migration guide; do not mix major versions.`);
else pass(`Theme is pinned to v4.${pinMatch[2]}.${pinMatch[3]}.`);
for (const [script, command] of Object.entries(REQUIRED_NPM_SCRIPTS)) {
  if (!pkg.scripts?.[script]) fix(`package.json has no "${script}" script. Add "${script}": "${command}".`);
  else if (pkg.scripts[script] !== command && script !== 'build') warn(`package.json script "${script}" runs "${pkg.scripts[script]}" instead of "${command}".`);
}
for (const old of Object.keys(OLD_NPM_SCRIPTS)) {
  if (pkg.scripts?.[old]) warn(`package.json still has old v3 script "${old}". Delete it; use "${OLD_NPM_SCRIPTS[old]}".`);
}
if (Object.keys(REQUIRED_NPM_SCRIPTS).every((s) => pkg.scripts?.[s])) pass('All required npm scripts are present.');

for (const stub of REQUIRED_WORKFLOW_STUBS) {
  const text = await read(`.github/workflows/${stub}`);
  if (!text) {
    fix(`Missing workflow stub .github/workflows/${stub}. Copy that one file from starter/.github/workflows/ in the chalkline-theme repo. This is the only kind of file you ever copy by hand, and only when a new action is added.`);
    continue;
  }
  const reusable = stub.replace(/\.yml$/, '-reusable.yml');
  if (!text.includes(`/.github/workflows/${reusable}@v4`)) fix(`.github/workflows/${stub} does not call the Chalkline v4 reusable workflow ${reusable}@v4. Replace it with the stub from starter/.github/workflows/.`);
  else pass(`Workflow stub ${stub} calls the central v4 logic.`);
}
for (const old of OLD_WORKFLOW_FILES) {
  if (await exists(`.github/workflows/${old}`)) fix(`Old v3 workflow .github/workflows/${old} is still there and duplicates a v4 action. Delete it.`);
}

const admin = await read('public/admin/config.yml');
if (!admin) warn('No web-editor config (public/admin/config.yml). Fine if you never use /admin/.');
else {
  if (!/^media_folder:/m.test(admin)) fix('public/admin/config.yml has no top-level media_folder; the web editor will refuse to load.');
  if (admin.includes('YOUR-GITHUB-NAME')) fix('public/admin/config.yml still says YOUR-GITHUB-NAME. Put your GitHub name and repository there.');
  if (/^media_folder:/m.test(admin) && !admin.includes('YOUR-GITHUB-NAME')) pass('Web-editor config has media_folder and a real repository name.');
}
if (await exists('src/content/posts/welcome/index.md')) warn('Starter sample article "welcome" is still there. Delete it when you have your own articles.');
else pass('No starter sample article left behind.');

for (const [status, message] of lines) console.log(`${status.padEnd(4)}  ${message}`);
const counts = { PASS: 0, WARN: 0, FIX: 0 };
for (const [s] of lines) counts[s]++;
if (process.env.GITHUB_ACTIONS) {
  for (const [s, m] of lines) {
    if (s === 'WARN') console.log(`::warning title=Site setup check::${m}`);
    if (s === 'FIX') console.log(`::error title=Site setup check::${m}`);
  }
  if (process.env.GITHUB_STEP_SUMMARY) {
    const md = ['## Site setup check', '', ...lines.map(([s, m]) => `- **${s}** ${m}`), ''].join('\n');
    await fs.appendFile(process.env.GITHUB_STEP_SUMMARY, md).catch(() => {});
  }
}
console.log(`\n${counts.PASS} pass, ${counts.WARN} warnings, ${counts.FIX} to fix.`);
if (counts.FIX || (strict && counts.WARN)) process.exit(1);
