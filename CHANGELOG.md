<!-- What changed in each version of chalkline-theme, and how. Newest goes on top. -->
# Changelog

## 4.1.0 (2027-01-01)

### Added
- Generated posts index: the new Update posts index action regenerates
  POSTS.md (every article: date, title, folder, updated date,
  draft/published, words) and DRAFTS.md (unfinished articles only) at
  the site root whenever an article changes, so drafts are easy to find
  and stale articles are easy to scan. Generated files; do not edit by
  hand. Existing sites: copy the one new stub
  .github/workflows/update-posts-index.yml from starter/ (the site
  setup check names it) and add the create-posts-index script.

## 4.0.0 (2026-12-29)

Major version because the maintenance contract changes: sites no longer
own copies of workflow logic.

### Changed
- Site workflows are thin stubs (when to run + permission only) calling
  reusable workflows in this repo at the moving `v4` tag. Checks and
  tools expand centrally; sites pick expansions up on the next run.
  Manual copying remains only for a new action or a new major version,
  and the site setup check fails loudly naming the stub to copy.
- Self-documenting names everywhere. "Doctor" is now the site setup
  check; actions read "Check that the site builds", "Check site setup
  and images", "Check links to other websites", "Import articles from
  WordPress (one time only)", "Update the Chalkline theme". Settings,
  scripts, commands, and files renamed to match (old names are listed
  in the migration guide; the updater renames them preserving values).
- site.json notes shortened to one line each; names carry the meaning.

### Added
- Weekly theme update action: newest v4.x pin, settings/scripts
  migration, setup check + full build, then a pull request into the
  production branch (or automatic merge / off, by `themeUpdates`).
  Built-in GitHub token only; never touches workflow files or content.
- `productionBranch` setting. Link fixing refuses to run on it;
  report mode runs anywhere; the monthly run is report-only.
- Readable link report: plain summary first, grouped by action
  needed / automatically fixable / probably fine, article title and
  link text, old/new addresses on separate lines, downloadable
  link-report.md/.csv. Trivial redirects listed separately.
- Setup-and-images check uploads image-report.csv as a downloadable
  artifact and lists unused images in the run summary.
- Setup check prints a PASS/WARN/FIX audit; old or unknown setting
  names fail with the exact rename instead of silently doing nothing.

## 3.10.7 (2026-12-29)

### Fixed
- Manual workflows (external links, import, site checks) run on
  the branch you start them from instead of hard-coded dev.
  Commits land on that same branch.

## 3.10.6 (2026-12-29)

### Fixed
- Workflows use actions/checkout@v5 and actions/setup-node@v5;
  no more Node.js 20 deprecation annotation on every run.

## 3.10.5 (2026-12-29)

### Fixed
- Doctor no longer demands doctorCheck be true/false; it
  validates "warn" / "fail" / "off".

## 3.10.4 (2026-12-29)

### Changed
- Sync removed. GitHub forbids workflow tokens pushing workflow
  changes, so automated sync could never update the files that
  matter most. Doctor (automatic in Build check, annotations)
  now reports exactly which managed files differ from the pinned
  theme; updated workflows are uploaded by hand from the starter
  folder. No tokens, no extra button.

## 3.10.3 (2026-12-29)

### Fixed
- Sync workflow declares `workflows: write` permission; without it
  GitHub rejects pushes that update workflow files.

## 3.10.2 (2026-12-29)

### Fixed
- Sync/external-fix/import workflows push explicitly to `dev`
  (`git push origin HEAD:dev`) and no longer mask a failed push
  as "nothing to sync". A green run now means the commit landed
  or there was genuinely nothing to commit.

## 3.10.1 (2026-12-29)

### Added
- Starter "Site checks" workflow: run doctor + image audit by hand
  from the Actions tab, results in the run log. Nothing committed.
- Doctor runs automatically in Build check; warnings become
  annotations. `doctorCheck` option: "warn" (default), "fail"
  (warnings turn the check red), "off".
- `chalkline-sync` (`npm run sync`) + starter "Sync from theme"
  workflow: adds missing workflows, scripts and documented options
  from the pinned theme. Managed workflows carry a DO NOT EDIT header and are overwritten; custom-*.yml, settings values and content are never touched.

## 3.10.0 (2026-12-29)

### Added
- Related articles and older/newer links under each article
  (`showRelated`, `relatedCount`, `showPrevNext` options).
- `chalkline-doctor` (`npm run doctor`): plain-language setup check.
- Image audit summary: total MB, unused count, largest files.

## 3.9.0 (2026-12-29)

### Added
- External link arrow now applies inside article and page text too,
  not just menu links. Own-domain links are not marked. Same
  `externalLinkArrow` option controls both.

## 3.8.2 (2026-12-29)

### Fixed
- External link fix mode actually included (missed in 3.8.0/3.8.1 tags).

## 3.8.1 (2026-12-29)

### Added
- External link fix mode (see 3.8.0 entry; shipped here).

## 3.8.0 (2026-12-29)

### Changed
- **WordPress import is one run only.** The importer now replaces only
  the starter's sample content. If any real posts or pages exist it
  stops with an error explaining that re-running would destroy every
  edit since the import, and that importing again means starting over
  with a fresh copy of the site repository. The `--force` flag is
  gone. The error message is the documentation, for people who never
  read the README.
- **External link fix mode.** `npm run external-links -- --fix`
  updates moved links to their new address and unlinks dead links
  (text stays); unverified links are never touched. The starter
  workflow gains a manual fix mode that commits to `dev` for review;
  the monthly schedule stays report-only.

## 3.7.1 (2026-12-29)

### Added
- **Starter build check workflow.** New sites now build on every push
  and pull request in GitHub Actions, so failures - including the
  internal link check - surface as a red X on the commit, with the
  problem list at the end of the run log, before anything merges or
  deploys. Off switch: disable the workflow, or set the repo variable
  `CHALKLINE_BUILD_CHECK` to `off`.

## 3.7.0 (2026-12-29)

### Added
- **Internal link check.** Every site-relative link and image in the
  generated HTML is validated against the generated pages at build
  time. `internalLinkCheck` in `site.json`: `"fail"` (default) stops
  the build listing each broken link and the page it appears on,
  `"warn"` prints the list and builds, `"off"` skips. External links
  are never checked at build time.
- **External link report.** `chalkline-external-links` (`npm run external-links`) checks
  outlinks in content and menus and classifies them dead (404/410),
  moved, or unverified (403/429/timeout - blocked checkers are never
  reported as dead). Warnings only. The starter includes a monthly
  "External links" workflow (1st of the month, plus manual runs);
  disable it in the Actions tab or set `externalLinkCheck: "off"`.
- **External menu links** in the header and footer are marked with an
  arrow and a screen-reader "(external)" note automatically
  (`externalLinkArrow`, default true).
- **Build check** now verifies the starter editor config defines a
  top-level `media_folder`, the omission that broke the editor twice.
- **Starter `site.json` documents every option** with a note, including
  the new link-check and arrow settings.

## 3.6.0 (2026-12-26)

### Added
- **Starter parity.** A new site from `chalkline-new` now includes the
  `/admin/` web editor (Sveltia CMS, saves to the `dev` branch) and the
  one-click "Import from WordPress" workflow, matching a hand-built
  site. `chalkline-new` takes an optional GitHub name argument to fill
  in the editor's repo setting.
- **Importer report.** The WordPress importer ends with a report of
  what was imported, pages skipped by the `pages` list, custom post
  types it does not import, and every file it could not download.
  Missing files now fail the run (after writing) so the import
  workflow commits nothing instead of landing broken images silently.
  API failures name the address and HTTP status instead of a generic
  error. Drafts, private posts and comments remain unreadable without
  a WordPress login, and the report says so.
- **Purpose-named looks.** The color schemes are now `professional`
  (navy/yellow, technical sans) and `warm` (teal/coral, serif, rounder
  and roomier), named for their audience instead of a person and a
  city, plus a new `accessible` look: large text, high contrast,
  fewer columns, for sites whose readers may be on cheap phones or
  have low vision. A look is a bundle of design tokens (palette,
  type, shape, density); layout and behavior never change. The old
  names `mark`, `miami`, `navy` and `teal` still work, so existing
  sites need no change. Adding `?look=warm` (or any look name) to a
  page address previews it without rebuilding; nothing is stored.
  The HTML attribute is now `data-look` (was `data-site`).

## 3.5.0 (2026-12-25)

### Added
- **Share cards and search basics on every page.** Canonical link, Open
  Graph and Twitter tags (article pages use their top image and publish
  dates), structured data, and a phone browser-chrome color. Optional
  site.json settings: `author`, `image` (default share image) and
  `favicon`.
- **Read time.** Cards and article pages show `4 min read`, counted at
  build time from the article text. Set `"showReadTime": false` in a
  site's `src/site.json` to hide it.
- **Full-text filtering.** The filter box now appears on the articles,
  category, tag and tags pages, and matches words anywhere in an
  article, using a generated `/search-index.json` downloaded when a
  visitor starts typing.
- **Build check.** GitHub Actions builds the starter site against the
  theme on every push and pull request, so a broken theme is caught
  before it is tagged. Free on public repos; on a private repo it uses
  the included Actions allowance and can be switched off with the
  `CHALKLINE_BUILD_CHECK=off` repository variable.
- **COSTS.md.** Everything in the workflow that can cost money
  (Actions, Codespaces, Cloudflare, domain), the free allowances, and
  how to stay at $0 with $0 budgets.

### Removed
- The stale `package-lock.json` (it still said 3.1.1). Sites install the
  theme by git tag and resolve its two dependencies themselves.



## 3.4.0 (2026-12-23)

### Added

- **RSS feed, sitemap and robots.txt for every site.** The theme now
  generates `/feed.xml` (newest 20 articles), `/sitemap.xml` (every page
  address, from the same route list that builds the site) and
  `/robots.txt` (allows indexing, points at the sitemap). Every page
  advertises the feed in its head so feed readers can find it. Nothing to
  configure; name, address and intro come from `site.json`. The old
  WordPress feed address `/feed/` redirects to `/feed.xml` with a 301
  (generated `_redirects` file), so existing subscriptions keep working.

### Changed

- The 404 page heading and browser-tab title now read
  "404 - Page not found".

## 3.3.5 (2026-12-22)

### Fixed

- Topic counters working release after the broken 3.3.0/3.3.1 builds:
  `routes.mjs` syntax, missing frontmatter delimiters in `TopicChips.astro`
  and `TagCloud.astro`, and a default empty tag list in `TagCloud`.
  Versions 3.3.2–3.3.4 were intermediate fixes and should not be used.




  

## 3.3.1 (2026-12-22)

### Fixed

- Fixed a syntax error in `src/routes.mjs` introduced with topic counters in 3.3.0. The `const topics` declaration had been placed on the same line as a comment, so it was commented out and builds failed.





## 3.3.0 (2026-12-22)

### Added

- **Configurable article counters.** Categories and tags now show article counts in parentheses, for example `Computer security (18)` and `privacy (7)`, on the home page, articles page, tags page, and category/tag pages. Counts are shown by default; set `"showCounts": false` in a site's `src/site.json` to hide them.



<!-- Fixes to the WordPress import tool -->
## 3.2.0 (2026-12-23)
- Added a generic starter site (`starter/`) and the `chalkline-new` command to copy it.
- Rewrote the README with complete setup, WordPress, update and release steps.

## 3.1.1 (2026-12-22)
- The import stops if posts or pages already exist, unless run with `--force`.
- WordPress is read before anything is deleted.
- Images are found at any folder depth and in other upload folders.
- Image files are prefixed with year and month so names don't clash.





## 3.1.0 (2026-12-22)

### Changed

- **Conventional Astro layout.** Components moved to `src/components/`, layouts to `src/layouts/`, and styles to `src/styles/global.css`. Header and Footer were split out of the old `Base.astro` into `src/components/Header.astro` and `src/components/Footer.astro`. No site configuration changes required; old export names remain as compatibility aliases.


## 3.0.3 (2026-12-22)
- Simplified the footer to one row and removed the footer blurb.
- Removed the "Read the latest" button from the home page.

## 3.0.2 (2026-12-22)
- Added a "Featured" label to the featured card.
- Reduced the padding under the home page headline.


## 3.0.1 (2026-12-22)

### Fixed
- **Sideways scrolling on phones.** In `src/theme.css`, `overflow-wrap: break-word`
  on `article` wraps long words, and `overflow-wrap: anywhere` on article links
  lets long web addresses break at any character.
- **Long, cut-off card summaries.** In `src/theme.css`, `-webkit-line-clamp: 3`
  on `.card p` shows three lines and ends with an ellipsis. The stored summaries
  are unchanged.
- **Explore repeating Latest.** In `src/routes.mjs`, the carousel's pool was
  `ordered.slice(1)`, which skipped only the featured article. It is now
  `ordered.slice(1 + site.homeCount)`, which also skips the Latest articles.

### Added
- **Search descriptions for pages.** `src/content.mjs` now accepts an optional
  `description` on pages, and `src/views/PageView.astro` passes it to
  `Base.astro`. Pages without one use the site intro.

## 3.0.0 (2026-12-22)
Changes since 1.3.0.

### Added
- **One-line site setup.** `src/integration.mjs` fills in default settings,
  adds the theme's pages and sets up redirects.
- **Automatic pages.** `src/routes.mjs` lists every address from the content,
  and `src/pages/router.astro` picks the matching view.
- **Content rules.** `src/content.mjs` defines the fields posts and pages may
  have. The build stops if one is wrong.
- **Carousel.** `src/Carousel.astro` is a scrolling row with arrow buttons.
  A small script shuffles the cards on each visit when the order is "random".
- **Home page sections.** `src/Landing.astro` shows the blocks listed in
  `home.sections` in `site.json`, in that order.
- **Overlapping featured card.** A negative top margin in `src/theme.css`
  pulls the card up over the dark header.
- **Filter box.** `src/views/ListView.astro` hides cards that don't contain
  the typed text.
- **Tag cloud.** `src/routes.mjs` sizes each tag by how often it is used,
  on a log scale so one popular tag doesn't dwarf the rest.
- **WordPress import.** `bin/import.mjs` reads the WordPress API, converts
  posts to Markdown and downloads their images.
- **Image report.** `bin/image-report.mjs` lists every post image and its size
  in a CSV file.
