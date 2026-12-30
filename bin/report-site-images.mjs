#!/usr/bin/env node
// Report site images: lists every image stored beside an article, so you can
// decide which to keep, replace, or delete. Run: npm run report-site-images
// Prints unused filenames and writes image-report.csv (downloadable artifact
// in GitHub Actions; open it in Excel or Sheets).
import fs from 'node:fs/promises';
import path from 'node:path';

// "sharp" (installed with Astro) reads image dimensions. If missing, sizes are skipped.
let sharp = null;
try { sharp = (await import('sharp')).default; } catch { /* dimensions will be blank */ }

const root = "src/content/posts"; // run from the site folder
const rows = [['post', 'file', 'used_as', 'width', 'height', 'size_kb', 'image_credit']];

for (const slug of await fs.readdir(root)) {
  const dir = path.join(root, slug);
  if (!(await fs.stat(dir)).isDirectory()) continue;          // skip stray files

  // Split the post into its top block (frontmatter) and body text.
  const md = await fs.readFile(path.join(dir, 'index.md'), 'utf8').catch(() => '');
  const [, front = '', body = ''] = md.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/) ?? [];
  const credit = (front.match(/^imageCredit:\s*"(.*)"/m) ?? [])[1] ?? '';

  for (const file of await fs.readdir(dir)) {
    if (!/\.(jpe?g|png|gif|webp|avif|svg)$/i.test(file)) continue; // images only
    // Where is this image used: the card/top image, inside the text, or nowhere?
    const uses = [front.includes(`./${file}`) && 'top image', body.includes(`./${file}`) && 'in text'].filter(Boolean);
    const info = sharp ? await sharp(path.join(dir, file)).metadata().catch(() => ({})) : {};
    const kb = Math.round((await fs.stat(path.join(dir, file))).size / 1024);
    rows.push([slug, file, uses.join(' + ') || 'UNUSED', info.width ?? '', info.height ?? '', kb, credit]);
  }
}

// Write the CSV, quoting every cell so commas in names cannot break it.
await fs.writeFile('image-report.csv', rows.map((r) => r.map((c) => `"${c}"`).join(',')).join('\n') + '\n');
const noCredit = rows.slice(1).filter((r) => !r[6]).length;
const totalMb = rows.slice(1).reduce((n, r) => n + (+r[5] || 0), 0) / 1024;
const unused = rows.slice(1).filter((r) => r[2] === 'UNUSED');
const largest = [...rows.slice(1)].sort((a, b) => b[5] - a[5]).slice(0, 5);
console.log(`${rows.length - 1} images, ${totalMb.toFixed(1)} MB total; ${noCredit} have no image_credit note; ${unused.length} unused.`);
console.log('Largest:');
for (const r of largest) console.log(`  ${r[5]} KB  ${r[0]}/${r[1]}  (${r[2]})`);
if (unused.length) { console.log('Unused images:'); for (const r of unused) console.log(`  ${r[0]}/${r[1]} (${r[5]} KB)`); }
console.log('Details: image-report.csv');
if (process.env.GITHUB_STEP_SUMMARY) {
  const md = ['## Site images', '', `${rows.length - 1} images, ${totalMb.toFixed(1)} MB total; ${noCredit} have no image credit note; ${unused.length} unused.`, '',
    ...(unused.length ? ['Unused images:', ...unused.map((r) => `- ${r[0]}/${r[1]} (${r[5]} KB)`), ''] : []),
    'Download the image-report.csv artifact for every image.'].join('\n');
  await fs.appendFile(process.env.GITHUB_STEP_SUMMARY, md + '\n').catch(() => {});
}
