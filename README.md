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
npx --yes --package=github:satterfi/chalkline-theme#v3.5.0 chalkline-new . mysite.com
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
  address) and edit its `index.md`. Put pictures in the same folder and link them as `
