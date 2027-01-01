// Shared list of every site.json setting, old v3 names, required
// workflow stubs, and npm scripts. Used by the site setup check and
// the theme updater so both audit against the same list.
export const SETTINGS = {
  url: { type: 'string', note: 'Public site address, for example https://www.example.com.' },
  name: { type: 'string', note: 'Site name shown in header, footer, and browser tab.' },
  headline: { type: 'string', note: 'Large heading on the home page.' },
  intro: { type: 'string', note: 'Sentence under the headline; also the default search description.' },
  author: { type: 'string', note: 'Optional author name for share cards. Empty uses the site name.' },
  image: { type: 'string', note: 'Optional default share-card image path. Empty means none.' },
  favicon: { type: 'string', note: 'Optional favicon path. Empty means none.' },
  look: { type: 'choice', choices: ['professional', 'warm', 'accessible'], note: 'Design set: professional, warm, or accessible.' },
  style: { type: 'object', note: 'Optional design overrides as CSS variables. {} means none.' },
  nav: { type: 'array', note: 'Header menu links, left to right: label + href.' },
  footer: { type: 'object', note: 'Footer legal text and links. links may be [] for none.' },
  markLinksToOtherWebsitesWithArrow: { type: 'boolean', default: true, note: 'true adds ↗ to links to other websites. Default true.' },
  home: { type: 'object', note: 'Home page blocks in order: featured, topics, carousel, tagCloud, latest.' },
  latestArticleCountOnHomePage: { type: 'number', default: 12, note: 'Articles under Latest on the home page. Default 12.' },
  archive: { type: 'object', note: 'All-articles page heading and introduction.' },
  tagCloud: { type: 'object', note: 'Tags page heading and introduction.' },
  showArticleCountsBesideTopics: { type: 'boolean', default: true, note: 'true shows counts like privacy (7). Default true.' },
  showReadingTime: { type: 'boolean', default: true, note: 'true shows “4 min read”. Default true.' },
  showRelatedArticles: { type: 'boolean', default: true, note: 'true shows related articles under each article. Default true.' },
  relatedArticleCount: { type: 'number', default: 3, note: 'How many related articles to show. Default 3.' },
  showOlderAndNewerArticleLinks: { type: 'boolean', default: true, note: 'true shows older/newer links under each article. Default true.' },
  routes: { type: 'object', note: 'Web-address folders. Changing these breaks existing links.' },
  redirects: { type: 'object', note: 'Old address -> new address forwards. {} means none.' },
  brokenLinksWithinThisSite: { type: 'choice', choices: ['fail', 'warn', 'off'], default: 'fail', note: 'Broken internal links at build time: fail, warn, or off. Default fail.' },
  checkLinksToOtherWebsites: { type: 'choice', choices: ['warn', 'off'], default: 'warn', note: 'Monthly report on links to other websites: warn or off. Default warn.' },
  siteSetupCheckWarnings: { type: 'choice', choices: ['warn', 'fail', 'off'], default: 'warn', note: 'Setup-check warnings in the build check: warn, fail, or off. Default warn.' },
  productionBranch: { type: 'string', default: 'main', note: 'Branch that publishes the live site. Default main.' },
  themeUpdates: { type: 'choice', choices: ['pull-request', 'merge-automatically', 'off'], default: 'pull-request', note: 'Weekly theme update: pull-request, merge-automatically, or off. Default pull-request.' },
  wordpressImport: { type: 'object', note: 'One-time WordPress import settings. Delete if never importing.' },
};
export const OLD_SETTING_NAMES = {
  externalLinkArrow: 'markLinksToOtherWebsitesWithArrow',
  homeCount: 'latestArticleCountOnHomePage',
  showCounts: 'showArticleCountsBesideTopics',
  showReadTime: 'showReadingTime',
  showRelated: 'showRelatedArticles',
  relatedCount: 'relatedArticleCount',
  showPrevNext: 'showOlderAndNewerArticleLinks',
  internalLinkCheck: 'brokenLinksWithinThisSite',
  externalLinkCheck: 'checkLinksToOtherWebsites',
  doctorCheck: 'siteSetupCheckWarnings',
  import: 'wordpressImport',
};
export const OLD_WORDPRESS_IMPORT_KEYS = {
  wordpress: 'wordpressSiteAddress',
  extraApiBases: 'extraWordpressApiAddresses',
  pages: 'pageSlugsToImportAsPages',
  uploadFolders: 'extraImageUploadFolders',
};
export const REQUIRED_WORKFLOW_STUBS = [
  'check-that-the-site-builds.yml',
  'check-site-setup-and-images.yml',
  'check-links-to-other-websites.yml',
  'import-articles-from-wordpress.yml',
  'update-the-chalkline-theme.yml',
  'update-posts-index.yml',
];
export const OLD_WORKFLOW_FILES = [
  'build-check.yml', 'external-links.yml', 'import.yml', 'site-checks.yml',
];
export const REQUIRED_NPM_SCRIPTS = {
  build: 'astro build',
  'check-site-setup': 'chalkline-check-site-setup',
  'report-site-images': 'chalkline-report-site-images',
  'check-links-to-other-websites': 'chalkline-check-links-to-other-websites',
  'import-articles-from-wordpress': 'chalkline-import-articles-from-wordpress',
  'update-the-chalkline-theme': 'chalkline-update-the-chalkline-theme',
  'create-posts-index': 'chalkline-create-posts-index',
};
export const OLD_NPM_SCRIPTS = {
  doctor: 'check-site-setup',
  images: 'report-site-images',
  'external-links': 'check-links-to-other-websites',
  import: 'import-articles-from-wordpress',
};
