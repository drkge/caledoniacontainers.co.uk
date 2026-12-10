import { glob } from "astro/loaders";
import { defineCollection } from "astro:content";
import { z } from "astro/zod";

const service = defineCollection({
  loader: glob({ base: "./src/content/service", pattern: "**/*.{md,mdx}" }),
  schema: ({ image }) =>
    z.object({
      title: z.string(),
      /** One line: used on cards, the page header and the meta description. */
      description: z.string(),
      /** Display order in grids and navigation. */
      order: z.number(),
      heroImage: image(),
      heroAlt: z.string(),
      /** Title for search results and browser tabs; defaults to the title. Name the place, e.g. "…, Ayrshire". */
      metaTitle: z.string().optional(),
      /** Description for search results; defaults to the description. Up to about 155 characters. */
      metaDescription: z.string().max(160).optional(),
      /** Which part of the hero to keep when it is cropped to 1200 x 630 for link previews. */
      shareCrop: z.enum(["attention", "centre", "top", "bottom"]).default("attention"),
      /** Short "at a glance" points shown above the body copy. */
      highlights: z.array(z.string()).default([]),
    }),
});

export const collections = { service };
