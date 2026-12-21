# site-theme
Shared Astro theme. Customize a site in three levels, simplest first:

1. **site.json** (in the site repo): name, headline, intro, menu, footer, `look` (`mark` or `miami`), and `style`, a list of overrides.
   Example: `"style": { "--cols": "3", "--accent": "#2fbf9b", "--page": "70rem" }`
2. **Your own CSS**: add a file such as `src/custom.css` to the site and `import '../custom.css'` in a page.
3. **Replace a piece**: copy a theme file (for example `Card.astro`) into the site and import your copy instead of the theme's.

Variables you can override: --cols --page --gap --bg --card --ink --soft --hero --on --accent --link --head
To release a change: commit, then `git tag v1.x.0 && git push origin v1.x.0`, and bump the version in each site.

## Footer
In site.json, `footer` is an object: `{ "blurb": "...", "links": [{"label": "About", "href": "/about/"}], "legal": "..." }`.
(A plain text footer from older versions still works.)

## Posts without images
They get generated cover art (colors come from the title), so no stock photo is needed.
