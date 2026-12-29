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
the build-check workflow on a public repo, and Cloudflare static hosting
are all free, and the only unavoidable cost is a domain name if you want
one. The metered traps are Codespaces storage and private-repo Actions
minutes past the free allowance. [COSTS.md](COSTS.md) lists everything
that can cost money, the free allowances, the switch that turns the
build check off, and how to set $0 budgets so GitHub blocks usage
instead of billing you. Read it before your first Codespace.

## Start a new site

You need a GitHub account, a Cloudflare account and, for your own address, a domain added to
Cloudflare. The commands run on any computer with Node 22.12 or newer and Git, or in a GitHub Codespace (metered past a free quota — see [COSTS.md](COSTS.md); delete the codespace when you are done).

### 1. Create the site
1. On GitHub, create a repo named after your domain with hyphens (`mysite-com`). Check **Add a README**.
2. Open it in a Codespace (**Code > Codespaces > Create**) and run, using your own domain:

```bash
# Copy the starter into this folder and fill in your domain
npx --yes --package=github:satterfi/chalkline-theme#v3.10.5 chalkline-new . mysite.com your-github-name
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
  name in `public/admin/config.yml` (filled in by `chalkline-new` if you gave it).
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
1. Add to `src/site.json` (put a comma after the entry before it):
   `"import": { "wordpress": "https://www.mysite.com", "pages": ["about", "contact"] }`
2. Run it from the repo's **Actions** tab ("Import from WordPress" > **Run workflow**),
   posts and pages**, including the sample ones. The importer ends with a report:
   what was imported, what was skipped, and any file it could not download. If a
   file is missing it fails on purpose and the workflow commits nothing, so fix
   the cause and run it again.
3. Run `npm run build`. Then search for pictures left behind; this should print nothing:
   `grep -rn "wp-content" src/content`
4. Commit, publish and check the site before pointing your domain at Cloudflare.
   If your old uploads are in another folder, add `"uploadFolders": ["/old"]` to `import` and repeat.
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
| `homeCount` | how many articles the home page lists under the featured one |
| `archive`, `tagCloud` | `title` and `intro` text of those two pages |
| `nav`, `footer` | header menu, and footer links and legal line |
| `showCounts` | show article counts beside categories and tags, for example `privacy (7)`; default `true`, set `false` to hide counts |
| `showReadTime` | show `4 min read` on cards and articles; default `true`, set `false` to hide it |
| `author` | author name for article structured data (default: the site `name`) |
| `image` | default share image, a path in the site `public` folder, for example `/share.jpg` (articles use their own top image) |
| `favicon` | browser-tab icon, a path in the site `public` folder, for example `/favicon.svg` |
| `style` | overrides, for example `{ "--cols": "3", "--accent": "#2fbf9b" }` |
| `redirects` | old address to new address, for example `{ "/old-page": "/articles/" }` |
| `import` | WordPress address, extra API addresses and which pages to import |
| `internalLinkCheck` | `"fail"` (default), `"warn"` or `"off"`: internal links/images validated at build time |
| `externalLinkCheck` | `"warn"` (default) or `"off"`: external outlink report (`npm run external-links`, monthly workflow) |
| `externalLinkArrow` | `true` (default) marks external menu links with an arrow; `false` hides it |

Style variables: --cols --page --gap --bg --card --ink --soft --hero --on --accent --link --head --size --radius

## Customizing beyond settings
- **Your own CSS:** add a stylesheet to the site and import it in a page or layout.
- **Replace a page:** create a file at the same address in the site's `src/pages/` (for example `src/pages/tags.astro`). The site's file wins.
- **Replace a piece:** copy a theme component into the site and use your copy.

## Tools (run from a site folder)
- `npx chalkline-new <folder> <domain> [github-name]` copies the starter site,
  including the `/admin/` web editor and the WordPress import workflow. It never
  overwrites files. The GitHub name lets the editor save back to your repo.
- `npx chalkline-import` copies posts, pages and images from WordPress. It stops if content exists
- `npm run images` lists every image beside a post, with size and credit, in `image-report.csv`.
- The starter includes a "Build check" workflow that builds the site
  on every push and pull request, so build failures (including broken
  internal links) surface in GitHub before anything merges or deploys.
- Internal links and images are validated at build time against the
  generated pages (`internalLinkCheck` in `site.json`: `fail` default,
  `warn`, `off`). External links are never checked at build time.
- `npm run external-links` reports external outlinks: dead (404), moved, and
  unverified (blocked/unreachable) as warnings. `--fix` updates moved
  links and unlinks dead ones. The starter includes a monthly
  "External links" workflow (report) with a manual fix mode; disable
  it in the Actions tab or set `externalLinkCheck: "off"`.

## Update a site to a newer theme
1. On `dev`, change the number after `#` in `package.json` to the new version. Commit and push; Build check verifies the site still builds.
2. Build check runs doctor automatically; annotations list any managed files (workflows, scripts, documented options) that differ from the pinned theme. Upload updated workflows from the theme starter folder; add missing scripts/options as doctor describes.
3. Merge `dev` into `main`. See [CHANGELOG.md](CHANGELOG.md) for what changed.
"Site checks" runs the same doctor by hand, plus the image audit.

## Release a new theme version (theme maintainers)
1. Set `"version"` in `package.json`, the version in `starter/package.json` and in the `npx` command
   above, and add a `CHANGELOG.md` entry.
2. Merge into `main`, then tag it:

```bash
git switch main && git pull
git tag v3.x.y && git push origin v3.x.y
```
