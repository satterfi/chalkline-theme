# Chalkline theme

Chalkline: one shared theme and framework for static article sites built with Astro.
A site is mostly a settings file (`src/site.json`) plus content. The theme adds
the pages, so nothing is copied from site to site and nothing is hard-coded to one site.

## What the theme builds for every site
- Home page: featured article, topics, latest articles.
- Article pages, category pages, tag pages.
- **All-articles, category and tag pages** with a filter box that searches the full text of every article. The tags page filters tags and topics by name.
- **Tag cloud page** (`/tags/` by default): bigger words are used on more articles.
- Plain pages (About, Contact) and a 404 page.
- **RSS feed** (`/feed.xml`), **sitemap** (`/sitemap.xml`) and **robots.txt**, generated from the same content.
- Canonical links, share cards (Open Graph/Twitter), structured data and read time (`4 min read`) on cards and articles.
- Footer, header menu, dark mode, resized images, scroll effect.
These pages are generated on every build, so WordPress "listing" pages are never stored as files.

## What it costs

Chalkline is free, and a site can run at $0: GitHub repo and web editor,
the GitHub Actions checks on a public repo, and Cloudflare static hosting
are all free, and the only unavoidable cost is a domain name if you want
one. The metered traps are Codespaces storage and private-repo Actions
minutes past the free allowance. [COSTS.md](COSTS.md) lists everything
that can cost money, the free allowances, the switch that turns the
checks off, and how to set $0 budgets so GitHub blocks usage
instead of billing you. Read it before your first Codespace.

## Start a new site

You need a GitHub account, a Cloudflare account and, for your own address, a domain added to
Cloudflare. The commands run on any computer with Node 22.12 or newer and Git, or in a GitHub Codespace (metered past a free quota — see [COSTS.md](COSTS.md); delete the codespace when you are done).

### 1. Create the site
1. On GitHub, create a repo named after your domain with hyphens (`mysite-com`). Check **Add a README**.
2. Open it in a Codespace (**Code > Codespaces > Create**) and run, using your own domain:

```bash
# Copy the starter into this folder and fill in your domain
npx --yes --package=github:satterfi/chalkline-theme#v4.0.0 chalkline-create-a-new-chalkline-site . mysite.com your-github-name
# Install, then check that the site builds
npm install && npm run build
# Save to main, then create the dev branch for your edits
git add -A && git commit -m "Start site" && git push
git switch -c dev && git push -u origin dev
```

To preview while editing, run `npm run dev` and open the address it shows.

### 2. Make it yours (on `dev`)
- `src/site.json`: site name, headline, intro, menu, footer and colors (table below).
- `src/content/pages/about/index.md` and `contact/index.md`: your own text.
- **Web editor:** once the site is published, `/admin/` (Sveltia CMS) edits posts
  and pages in the browser and saves to the `dev` branch. It needs your GitHub
  name in `public/admin/config.yml` (filled in by the create command if you gave it).
- **New article:** copy the `src/content/posts/welcome` folder, rename it (the name becomes the web
  address) and edit its `index.md`. Put pictures in the same folder and link them as `![description](./photo.jpg)`.
  A card picture is set with `image: "./photo.jpg"`. Give only one article `featured: true`.
  Delete `welcome` once you have your own.

### 3. Publish with Cloudflare
1. **Workers & Pages > Create**, then import your GitHub repo.
2. Use the Worker name `mysite-com` (it must match `wrangler.jsonc`), production branch `main`,
   build command `npm run build`, deploy command `npx wrangler deploy`.
3. Check the `workers.dev` address, then add `www.mysite.com` under the Worker's domain settings.

To publish later changes: open a pull request with **base: main**, **compare: dev**, and merge it.

## Move a WordPress site
Do steps 1 and 2 first, and keep WordPress online until you have checked every picture.
1. Set `wordpressImport` in `src/site.json`:
   `"wordpressImport": { "wordpressSiteAddress": "https://www.mysite.com", "pageSlugsToImportAsPages": ["about", "contact"] }`
2. Run it from the repo's **Actions** tab ("Import articles from WordPress (one time only)" > **Run workflow**),
   posts and pages**, including the sample ones. The importer ends with a report:
   what was imported, what was skipped, and any file it could not download. If a
   file is missing it fails on purpose and the workflow commits nothing, so fix
   the cause and run it again.
3. Run `npm run build`. Then search for pictures left behind; this should print nothing:
   `grep -rn "wp-content" src/content`
4. Commit, publish and check the site before pointing your domain at Cloudflare.
   If your old uploads are in another folder, add `"extraImageUploadFolders": ["/old"]` to `wordpressImport` and repeat.
5. The feed moves from WordPress's `/feed/` to `/feed.xml`; the theme redirects the old address with a 301, so existing subscriptions keep working.

## site.json settings
| Setting | Meaning |
| --- | --- |
| `url` | the live address, used for canonical links |
| `look` | `professional` (navy/yellow, technical), `warm` (teal/coral, serif, roomier) or `accessible` (large text, high contrast, fewer columns); old names still work; preview any with `?look=warm` in the address |
| `name`, `headline`, `intro` | site name and home page text |
| `routes.posts` | where articles live: `post` gives `/post/<name>/`; `""` gives `/<name>/` |
| `routes.categories`, `routes.tags` | where category and tag pages live |
| `routes.tagCloud`, `routes.archive` | addresses of the tag cloud and all-articles pages; `""` turns a page off |
| `latestArticleCountOnHomePage` | how many articles the home page lists under Latest |
| `archive`, `tagCloud` | `title` and `intro` text of those two pages |
| `nav`, `footer` | header menu, and footer links and legal line |
| `showArticleCountsBesideTopics` | counts like `privacy (7)`; default `true` |
| `showReadingTime` | show `4 min read`; default `true` |
| `author` | author name for article structured data (default: the site `name`) |
| `image` | default share image, a path in the site `public` folder, for example `/share.jpg` (articles use their own top image) |
| `favicon` | browser-tab icon, a path in the site `public` folder, for example `/favicon.svg` |
| `style` | overrides, for example `{ "--cols": "3", "--accent": "#2fbf9b" }` |
| `redirects` | old address to new address, for example `{ "/old-page": "/articles/" }` |
| `showRelatedArticles`, `relatedArticleCount` | related articles under each article; default `true`, `3` |
| `showOlderAndNewerArticleLinks` | older/newer links under each article; default `true` |
| `siteSetupCheckWarnings` | setup-check warnings: `"warn"` (default), `"fail"`, `"off"` |
| `productionBranch` | branch that publishes the live site; default `"main"` |
| `themeUpdates` | weekly theme update: `"pull-request"` (default), `"merge-automatically"`, `"off"` |
| `wordpressImport` | one-time WordPress import settings |
| `brokenLinksWithinThisSite` | `"fail"` (default), `"warn"`, `"off"` at build time |
| `checkLinksToOtherWebsites` | `"warn"` (default) or `"off"`: monthly other-websites link report |
| `markLinksToOtherWebsitesWithArrow` | `true` (default) adds ↗ to other-website links |

Style variables: --cols --page --gap --bg --card --ink --soft --hero --on --accent --link --head --size --radius

## Customizing beyond settings
- **Your own CSS:** add a stylesheet to the site and import it in a page or layout.
- **Replace a page:** create a file at the same address in the site's `src/pages/` (for example `src/pages/tags.astro`). The site's file wins.
- **Replace a piece:** copy a theme component into the site and use your copy.

## Actions: thin stubs in the site, real logic in the theme

Each site carries six tiny workflow files in `.github/workflows/`. A stub only
says **when** to run and **what permission** to grant; the real steps live in
this theme repo as reusable workflows and are fetched fresh on every run from
the moving `v4` tag. Improving a check here improves every site on its next
run — nobody copies workflow files down again. The only manual copy is a
genuinely new action (new trigger or permission) or a new major version; the
site setup check fails loudly and names the one stub file to copy.

- **Check that the site builds** — every push/pull request, read-only. Runs the
  site setup check, then builds. Broken links within the site fail the build.
  Off switch: repository variable `CHALKLINE_CHECK_THAT_THE_SITE_BUILDS=off`.
- **Check site setup and images** — manual, read-only. PASS/WARN/FIX audit of
  settings, scripts, stubs, and editor config, plus a downloadable
  `image-report.csv` with unused images listed in the run summary.
- **Check links to other websites** — monthly report-only on the production
  branch; manual report on any branch; manual fix mode commits moved/dead link
  fixes to a non-production branch and refuses to run on production. Report is
  downloadable (`link-report.md` / `.csv`) with a plain summary first.
- **Import articles from WordPress (one time only)** — manual; commits imported
  articles to the branch you start it from; stops if real content exists.
- **Update posts index** — when an article changes, and manual. Regenerates
  `POSTS.md` (every article: date, folder, updated date, draft/published,
  words) and `DRAFTS.md` (unfinished articles only) at the site root and
  commits them, so drafts are easy to find and stale articles easy to scan.
  Generated files; do not edit them by hand.
- **Update the Chalkline theme** — weekly. Finds the newest v4.x, updates the
  pin/settings/scripts, runs the setup check and a full build, then opens a
  pull request into `productionBranch`. `themeUpdates` in `src/site.json`:
  `"pull-request"` (default), `"merge-automatically"`, or `"off"`. Uses only
  GitHub's built-in token — no credentials to create or share. It never
  creates or changes workflow files, content, or custom files.

Forking the theme? Change `satterfi/chalkline-theme` in the six stubs (and
the package pin) to your fork; that owner name is the one place it appears.

## Tools (run from a site folder)
- `chalkline-create-a-new-chalkline-site <folder> <domain> [github-name]` copies the starter.
- `npm run check-site-setup` — PASS/WARN/FIX audit with exact remedies.
- `npm run report-site-images` — every article image, size, credit, unused list.
- `npm run create-posts-index` — regenerate POSTS.md and DRAFTS.md.
- `npm run check-links-to-other-websites` — report; add `-- --fix` on a
  non-production branch to update moved and unlink dead links.
- `npm run import-articles-from-wordpress` — one-time WordPress import.
- `npm run update-the-chalkline-theme` — same updater the weekly action runs.

## Update a site to a newer theme
Within v4 you do nothing: the weekly **Update the Chalkline theme** action
opens the pull request (or merges it, if you set that). To update right now,
run that action manually. A future v5 is a manual migration, because major
versions may rename settings and stubs; the setup check will say so.

## Release a new theme version (theme maintainers)
1. Set `"version"` in `package.json`, the pin in `starter/package.json`, the
   `npx` command above, and add a `CHANGELOG.md` entry.
2. Merge into `main`, tag the exact release, and move the major tag so every
   site stub picks up the new central logic on its next run:

```bash
git switch main && git pull
git tag v4.x.y && git push origin v4.x.y
git tag -f v4 && git push -f origin v4
```

Never move an exact `v4.x.y` tag; only the moving `v4` tag moves.
