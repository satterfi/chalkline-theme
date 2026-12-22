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
- Footer, header menu, dark mode, resized images, scroll effect.
These pages are generated on every build, so WordPress "listing" pages are never stored as files.

## Starting a new site (checklist)
1. Create a GitHub repo with hyphens in the name, for example `theguyfrommiami-com`.
2. Copy these files from an existing site: `package.json`, `astro.config.mjs`, `src/content.config.ts`,
   `src/site.json`, `wrangler.jsonc`, `.github/workflows/import.yml`, `.gitignore`.
3. Edit `src/site.json` (name, url, look, headline, menu, footer, routes, import) and `wrangler.jsonc` (name).
4. Run `npm install`, then `npm run import` if moving from WordPress, or add posts by hand.
5. Create the Cloudflare Worker from the repo: production branch `main`, build `npm run build`, deploy `npx wrangler deploy`.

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
| `nav`, `footer` | header menu, and footer blurb, links and legal line |
| `style` | overrides, for example `{ "--cols": "3", "--accent": "#2fbf9b" }` |
| `redirects` | old address to new address, for example `{ "/old-page": "/articles/" }` |
| `import` | WordPress address, extra API addresses and which pages to import |

Style variables: --cols --page --gap --bg --card --ink --soft --hero --on --accent --link --head

## Customizing beyond settings
- **Your own CSS:** add a stylesheet to the site and import it in a page or layout.
- **Replace a page:** create a file at the same address in the site's `src/pages/` (for example `src/pages/tags.astro`). The site's file wins.
- **Replace a piece:** copy a theme component into the site and use your copy.

## Tools (run from a site folder)
- `npm run import` runs `chalkline-import`: copies posts, pages and images from WordPress. Run it once, before you edit posts.
  It does not import WordPress listing pages. List the pages you want in `import.pages`.
- `npm run images` runs `chalkline-images`: lists every image beside a post, with size and credit, as `image-report.csv`.

## Releasing a change
Commit and push, then `git tag v3.x.y && git push origin v3.x.0`. Change the version in each site's
`package.json`, run `npm install`, commit and push. Sites stay on the version they name until you change it.




<!-- What changed in each version of chalkline-theme. Newest goes on top. -->
# Changelog

## 3.0.1 (2026-12-22)
- Long words and links wrap, so articles no longer scroll sideways on phones.
- Card summaries stop at three lines.
- Explore no longer repeats the featured article or anything in Latest.
- Pages such as About and Contact can have their own search description.

## 3.0.0 (2026-12-22)
Changes since 1.3.0:
- Added the WordPress import and image report tools.
- Added list pages, the tag cloud and the filter box.
- Added the carousel, home page sections and overlapping featured card.
- Moved page routing and content definitions into the theme.

