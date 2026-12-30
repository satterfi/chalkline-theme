#!/usr/bin/env node
// Update the Chalkline theme in a site folder: find the newest v4.x
// tag, move the pin, rename old v3 settings/scripts, add missing
// documented settings/scripts. Never touches content, custom files,
// identity settings (url/name/nav/...), or .github/workflows/ files
// (GitHub's built-in token cannot change those; new actions are
// copied by hand and the setup check says so loudly).
//   --site <folder>   site to update (default: current folder)
//   --latest <vX.Y.Z> use this version instead of asking GitHub
// Prints a summary and writes .chalkline-update-result.json with
// { changed, fromVersion, toVersion, themeUpdates, productionBranch }.
import fs from 'node:fs/promises';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import {
  SETTINGS, OLD_SETTING_NAMES, OLD_WORDPRESS_IMPORT_KEYS,
  REQUIRED_NPM_SCRIPTS, OLD_NPM_SCRIPTS,
} from './site-settings.mjs';

const args = process.argv.slice(2);
const opt = (name) => (args.includes(name) ? args[args.indexOf(name) + 1] : null);
const siteDir = opt('--site') ?? '.';
const at = (p) => path.join(siteDir, p);
const changes = [];

const pkg = JSON.parse(await fs.readFile(at('package.json'), 'utf8'));
const site = JSON.parse(await fs.readFile(at('src/site.json'), 'utf8'));
const pin = pkg.dependencies?.['chalkline-theme'] ?? '';
const fromVersion = (pin.match(/#(v\d+\.\d+\.\d+)$/) ?? [])[1] ?? 'unknown';
const major = Number((fromVersion.match(/^v(\d+)\./) ?? [])[1] ?? 4);

let latest = opt('--latest');
if (!latest) {
  const repo = (pin.match(/github:([^#]+)/) ?? [])[1] ?? 'satterfi/chalkline-theme';
  const { stdout } = await promisify(execFile)('git', ['ls-remote', '--tags', `https://github.com/${repo}.git`]);
  const versions = [...stdout.matchAll(/refs\/tags\/(v(\d+)\.(\d+)\.(\d+))$/gm)]
    .filter((m) => Number(m[2]) === major)
    .map((m) => ({ tag: m[1], parts: [Number(m[2]), Number(m[3]), Number(m[4])] }))
    .sort((a, b) => a.parts[1] - b.parts[1] || a.parts[2] - b.parts[2]);
  latest = versions.at(-1)?.tag;
  if (!latest) { console.error(`No v${major}.x tags found for ${repo}.`); process.exit(1); }
}
if (Number(latest.match(/^v(\d+)\./)[1]) !== major) {
  console.error(`Refusing to auto-update across major versions (${fromVersion} -> ${latest}). A new major version is a manual migration.`);
  process.exit(1);
}

// Rename old settings, preserving values. Rebuild in starter order
// so notes sit beside their settings.
const migrated = {};
for (const [key, value] of Object.entries(site)) {
  if (key.startsWith('_')) continue;
  const newKey = OLD_SETTING_NAMES[key] ?? key;
  if (newKey !== key) changes.push(`Renamed setting "${key}" to "${newKey}" (value kept).`);
  let v = value;
  if (newKey === 'wordpressImport' && v && typeof v === 'object') {
    v = Object.fromEntries(Object.entries(v).map(([k, val]) => {
      const nk = OLD_WORDPRESS_IMPORT_KEYS[k] ?? k;
      if (nk !== k) changes.push(`Renamed wordpressImport key "${k}" to "${nk}" (value kept).`);
      return [nk, val];
    }));
  }
  if (!(newKey in migrated)) migrated[newKey] = v;
}
const ordered = {
  _about: [
    'Settings for this site. Names starting with _ are notes; the theme ignores them.',
    'Every available setting is listed. Keep double quotes and no comma after the last item.',
  ],
  _costs: 'What can cost money and how to keep it at $0: see COSTS.md in the chalkline-theme repo.',
};
for (const [key, spec] of Object.entries(SETTINGS)) {
  if (key in migrated) { ordered[`_${key}`] = spec.note; ordered[key] = migrated[key]; }
  else if ('default' in spec) {
    ordered[`_${key}`] = spec.note;
    ordered[key] = spec.default;
    changes.push(`Added missing setting "${key}": ${JSON.stringify(spec.default)} (the previous invisible default, now written down).`);
  }
}
for (const [key, value] of Object.entries(migrated)) {
  if (!(key in ordered)) ordered[key] = value; // unknown settings kept; setup check flags them
}
const newSiteJson = JSON.stringify(ordered, null, 2) + '\n';
if (newSiteJson !== await fs.readFile(at('src/site.json'), 'utf8')) {
  await fs.writeFile(at('src/site.json'), newSiteJson);
  if (!changes.length) changes.push('Rewrote src/site.json notes in the short v4 form (values unchanged).');
}

// Scripts: add required, delete old names.
pkg.scripts ??= {};
for (const [script, command] of Object.entries(REQUIRED_NPM_SCRIPTS)) {
  if (!pkg.scripts[script]) { pkg.scripts[script] = command; changes.push(`Added npm script "${script}".`); }
}
for (const old of Object.keys(OLD_NPM_SCRIPTS)) {
  if (pkg.scripts[old]) { delete pkg.scripts[old]; changes.push(`Deleted old npm script "${old}" (use "${OLD_NPM_SCRIPTS[old]}").`); }
}
// Pin.
const newPin = pin.replace(/#v\d+\.\d+\.\d+$/, `#${latest}`);
if (newPin !== pin) { pkg.dependencies['chalkline-theme'] = newPin; changes.push(`Updated theme pin ${fromVersion} -> ${latest}.`); }
await fs.writeFile(at('package.json'), JSON.stringify(pkg, null, 2) + '\n');

const result = {
  changed: changes.length > 0,
  fromVersion, toVersion: latest,
  themeUpdates: ordered.themeUpdates ?? 'pull-request',
  productionBranch: ordered.productionBranch ?? 'main',
  changes,
};
await fs.writeFile(at('.chalkline-update-result.json'), JSON.stringify(result, null, 2) + '\n');
console.log(changes.length ? changes.map((c) => `- ${c}`).join('\n') : `Already up to date (${latest}); nothing changed.`);
