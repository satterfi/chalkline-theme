# Chalkline theme

Chalkline: one shared theme and framework for static article sites built with Astro.
A site is mostly a settings file (`src/site.json`) plus content. The theme adds
the pages, so nothing is copied from site to site and nothing is hard-coded to one site.

## What the theme builds for every site
- Home page: featured article, topics, latest articles.
- Article pages, category pages, tag pages.
- **All-articles page** with a filter box (`/articles/` by default).
- **Tag cloud page** (`/tags/` by default): bigger words are used on more articles.
- Plain pages (About, Contact) and a 404 page.
- **RSS feed** (`/feed.xml`), **sitemap** (`/sitemap.xml`) and **robots.txt**, generated from the same content.
- Footer, header menu, dark mode, resized images, scroll effect.
These pages are generated on every build, so WordPress "listing" pages are never stored as files.

## Start a new site

You need a GitHub account, a Cloudflare account and, for your own address, a domain added to
Cloudflare. The commands run in a GitHub Codespace, or on any computer with Node 22.12 or newer and Git.

### 1. Create the site
1. On GitHub, create a repo named after your domain with hyphens (`mysite-com`). Check **Add a README**.
2. Open it in a Codespace (**Code > Codespaces > Create**) and run, using your own domain:

```bash
# Copy the starter into this folder and fill in your domain
npx --yes --package=github:satterfi/chalkline-theme#v3.4.0 chalkline-new . mysite.com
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
2. Run `npx chalkline-import --force`. **This replaces all posts and pages**, including the sample ones.
3. Run `npm run build`. Then search for pictures left behind; this should print nothing:
   `grep -rn "wp-content" src/content`
4. Commit, publish and check the site before pointing your domain at Cloudflare.
   If your old uploads are in another folder, add `"uploadFolders": ["/old"]` to `import` and repeat.
5. The feed moves from WordPress's `/feed/` to `/feed.xml`; the theme redirects the old address with a 301, so existing subscriptions keep working.

## site.json settings
| Setting | Meaning |
| --- | --- |
| `url` | the live address, used for canonical links |
| `look` | `mark` (navy and yellow) or `miami` (teal and coral) |
| `name`, `headline`, `intro` | site name and home page text |
| `routes.posts` | where articles live: `post` gives `/post/<name>/`; `""` gives `/<name>/` |
| `routes.categories`, `routes.tags` | where category and tag pages live |
| `routes.tagCloud`, `routes.archive` | addresses of the tag cloud and all-articles pages; `""` turns a page off |
| `homeCount` | how many articles the home page lists under the featured one |
| `archive`, `tagCloud` | `title` and `intro` text of those two pages |
| `nav`, `footer` | header menu, and footer links and legal line |
| `showCounts` | show article counts beside categories and tags, for example `privacy (7)`; default `true`, set `false` to hide counts |
| `style` | overrides, for example `{ "--cols": "3", "--accent": "#2fbf9b" }` |
| `redirects` | old address to new address, for example `{ "/old-page": "/articles/" }` |
| `import` | WordPress address, extra API addresses and which pages to import |

Style variables: --cols --page --gap --bg --card --ink --soft --hero --on --accent --link --head

## Customizing beyond settings
- **Your own CSS:** add a stylesheet to the site and import it in a page or layout.
- **Replace a page:** create a file at the same address in the site's `src/pages/` (for example `src/pages/tags.astro`). The site's file wins.
- **Replace a piece:** copy a theme component into the site and use your copy.

## Tools (run from a site folder)
- `npx chalkline-new <folder> <domain>` copies the starter site. It never overwrites files.
- `npx chalkline-import` copies posts, pages and images from WordPress. It stops if content exists
  unless you add `--force`. It skips WordPress listing pages, which the theme generates.
- `npm run images` lists every image beside a post, with size and credit, in `image-report.csv`.

## Update a site to a newer theme
On `dev`, change the number after `#` in `package.json`, run `npm install && npm run build`,
commit, push and merge into `main`. See [CHANGELOG.md](CHANGELOG.md) for what changed.

## Release a new theme version (theme maintainers)
1. Set `"version"` in `package.json`, the version in `starter/package.json` and in the `npx` command
   above, and add a `CHANGELOG.md` entry.
2. Merge into `main`, then tag it:

```bash
git switch main && git pull
git tag v3.x.y && git push origin v3.x.y
```
