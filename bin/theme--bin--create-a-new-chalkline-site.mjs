#!/usr/bin/env node
// chalkline-create-a-new-chalkline-site: copies the starter site into a folder.
//   chalkline-create-a-new-chalkline-site <folder> <domain> [github-name]
//   for example:  chalkline-create-a-new-chalkline-site . mysite.com your-github-name
// The GitHub name fills in the web editor (public/admin/config.yml) so
// /admin/ can save edits back to the repo. Without it, the starter keeps
// the placeholder YOUR-GITHUB-NAME, which you replace by hand.
import fs from 'node:fs/promises';
import path from 'node:path';

const [folder, domain, owner] = process.argv.slice(2);
if (!folder || !/^[a-z0-9-]+(\.[a-z0-9-]+)+$/i.test(domain ?? '')) {
  console.error('Usage: chalkline-create-a-new-chalkline-site <folder> <domain> [github-name]   (domain like mysite.com, without www)');
  process.exit(1);
}
const bare = domain.toLowerCase().replace(/^www\./, '');   // mysite.com
const name = bare.replaceAll('.', '-');                    // mysite-com (repo and Worker name)
const starter = new URL('../starter/', import.meta.url).pathname;
const rename = { gitignore: '.gitignore', nvmrc: '.nvmrc' }; // restore the leading dots

// List every starter file and where it will go
const files = [];
for (const e of await fs.readdir(starter, { recursive: true, withFileTypes: true })) {
  if (!e.isFile()) continue;
  const from = path.join(e.parentPath, e.name);
  const rel = path.relative(starter, from);
  files.push([from, path.join(folder, rename[rel] ?? rel)]);
}

// Never overwrite: stop before writing anything if a file is already there
for (const [, to] of files) {
  if (await fs.stat(to).catch(() => null)) {
    console.error(`Stopped: ${to} already exists. Nothing was changed.`);
    process.exit(1);
  }
}

// Copy, filling in this site's own names
for (const [from, to] of files) {
  let text = (await fs.readFile(from, 'utf8'))
    .replaceAll('example-com', name)
    .replaceAll('example.com', bare);
  if (owner) text = text.replaceAll('YOUR-GITHUB-NAME', owner);
  await fs.mkdir(path.dirname(to), { recursive: true });
  await fs.writeFile(to, text);
}
console.log(`Created ${name} (${files.length} files).\nNext: npm install && npm run build`);
if (!owner) console.log('Note: replace YOUR-GITHUB-NAME in public/admin/config.yml with your GitHub name so the /admin/ editor can save.');
