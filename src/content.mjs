// Defines the fields every post and page may have (the "frontmatter" at the top
// of each index.md). Astro checks every file against this and stops the build,
// with a clear message, if a required field is missing or malformed.
// A site uses it with one line in src/content.config.ts:
//   export { collections } from 'chalkline-theme/content';
import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

// A post lives at posts/<name>/index.md. Its id (and web address) is <name>.
const generateId = ({ entry }) => entry.replace(/\/index\.md$/, '');

const posts = defineCollection({
  loader: glob({ pattern: '**/index.md', base: './src/content/posts', generateId }),
  // "image" lets Astro find, resize and optimize the picture beside the post.
  schema: ({ image }) => z.object({
    title: z.string(),                           // required: the headline
    date: z.coerce.date(),                       // required: publish date
    updated: z.coerce.date().optional(),         // optional: last changed
    description: z.string().default(''),         // summary for cards and search results
    categories: z.array(z.string()).default([]), // broad topics (shown on the home page)
    tags: z.array(z.string()).default([]),       // narrow labels (own pages, tag cloud)
    image: image().optional(),                   // optional: card and top image, e.g. ./photo.jpg
    imageAlt: z.string().default(''),            // description of the image for screen readers
    imageCredit: z.string().default(''),         // who made the image (shown as a caption)
    draft: z.boolean().default(false),           // true = hidden from the live site
    featured: z.boolean().default(false),        // true = big spot on the home page
  }),
});

// Pages such as About and Contact only need a title.
const pages = defineCollection({
  loader: glob({ pattern: '**/index.md', base: './src/content/pages', generateId }),

  // A page needs a title; the search engine description is optional.
  schema: z.object({ title: z.string(), description: z.string().optional() }),  

});

export const collections = { posts, pages };
