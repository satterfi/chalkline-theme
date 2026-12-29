#!/usr/bin/env node
// Chalkline sync: brings this site's theme-managed files up to the
// pinned theme version. Run:  npm run sync
// Managed files (overwritten): .github/workflows/*.yml from the
// starter. They carry a DO NOT EDIT header. Your own automation
// goes in custom-<something>.yml; sync never touches those.
// Merged (never overwritten): npm scripts and documented options in
// src/site.json are added when missing; your values stay.
// Review the diff before committing; the workflow commits to dev.
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const themeRoot = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const starter = path.join(themeRoot, 'starter');
const exists = async (p) => !!(await fs.stat(p).catch(() => null));
const added = [];

// 1. Workflows: theme-managed, overwritten from the starter.
// custom-*.yml files are the site's own and are never touched.
await fs.mkdir('.github/workflows', { recursive: true });
for (const file of await fs.readdir(path.join(starter, '.github/workflows'))) {
  const target = path.join('.github/workflows', file);
  const fresh = await fs.readFile(path.join(starter, '.github/workflows', file), 'utf8');
  const current = await fs.readFile(target, 'utf8').catch(() => null);
  if (current !== fresh) {
    await fs.writeFile(target, fresh);
    added.push(`${target} (${current === null ? 'new' : 'updated'})`);
  }
}

// 2. npm scripts: add any starter script the site does not have.
const pkg = JSON.parse(await fs.readFile('package.json', 'utf8'));
const starterPkg = JSON.parse(await fs.readFile(path.join(starter, 'package.json'), 'utf8'));
pkg.scripts ??= {};
for (const [name, cmd] of Object.entries(starterPkg.scripts)) {
  if (!pkg.scripts[name]) { pkg.scripts[name] = cmd; added.push(`package.json script "${name}"`); }
}
await fs.writeFile('package.json', JSON.stringify(pkg, null, 2) + '\n');

// 3. site.json options: add documented options the site has not
// written down, with the starter's default value and _note.
const site = JSON.parse(await fs.readFile('src/site.json', 'utf8'));
const starterSite = JSON.parse(await fs.readFile(path.join(starter, 'src/site.json'), 'utf8'));
// Only behavior options sync. Identity/content settings (url, name,
// nav, headline...) are yours and are never copied from the starter.
const OPTION_KEYS = ['look', 'externalLinkArrow', 'homeCount', 'showCounts',
  'showReadTime', 'showRelated', 'relatedCount', 'showPrevNext',
  'internalLinkCheck', 'externalLinkCheck', 'doctorCheck'];
for (const key of OPTION_KEYS) {
  if (!(key in starterSite) || key in site) continue;
  const value = starterSite[key];
  site[key] = value;
  if (starterSite[`_${key}`]) site[`_${key}`] = starterSite[`_${key}`];
  added.push(`site.json option "${key}"`);
}
await fs.writeFile('src/site.json', JSON.stringify(site, null, 2) + '\n');

if (added.length) {
  console.log('Synced (managed workflows overwritten; your files/settings untouched):');
  for (const line of added) console.log(`  ${line}`);
  console.log('Review the diff, adjust new option values, then commit.');
} else {
  console.log('Already up to date: no new starter files, scripts or options.');
}
