// @ts-check
import { defineConfig } from "astro/config";
import mdx from "@astrojs/mdx";
import sitemap from "@astrojs/sitemap";
import tailwindcss from "@tailwindcss/vite";
import icon from "astro-icon";
import { readdirSync } from "node:fs";
import { readdir, rename, rm } from "node:fs/promises";
import { fileURLToPath } from "node:url";

import { SITE_URL } from "./src/consts";
import { lastChanged } from "./src/lib/git-dates.mjs";

/**
 * The directory build format writes a redirect for "/parts.html" as
 * "parts.html/index.html", which GitHub Pages would serve only after an extra hop
 * to "/parts.html/". Flatten those back into plain files.
 * @type {import("astro").AstroIntegration}
 */
const flattenHtmlRedirects = {
  name: "flatten-html-redirects",
  hooks: {
    "astro:build:done": async ({ dir }) => {
      const root = fileURLToPath(dir);
      for (const entry of await readdir(root, { withFileTypes: true })) {
        if (!entry.isDirectory() || !entry.name.endsWith(".html")) continue;
        const folder = `${root}/${entry.name}`;
        await rename(`${folder}/index.html`, `${folder}.tmp`);
        await rm(folder, { recursive: true });
        await rename(`${folder}.tmp`, folder);
      }
    },
  },
};

/** Pages that deserve more weight than the default in the sitemap. */
const PRIORITIES = [
  [/^\/$/, 1.0, "monthly"],
  [/^\/services\/$/, 0.8, "monthly"],
  [/^\/services\/.+/, 0.7, "monthly"],
  [/^\/(about|contact)\/$/, 0.6, "yearly"],
];

/**
 * The source files behind each page, so its sitemap <lastmod> is the date its
 * content last changed.
 * @type {Map<string, string[]>}
 */
const SOURCES = new Map([
  ["/", ["src/pages/index.astro"]],
  ["/about/", ["src/pages/about.astro"]],
  ["/contact/", ["src/pages/contact.astro"]],
  ["/privacy/", ["src/pages/privacy.astro"]],
  ["/services/", ["src/pages/services/index.astro", "src/content/service"]],
]);
for (const f of readdirSync("./src/content/service").filter((f) => f.endsWith(".mdx"))) {
  SOURCES.set(`/services/${f.slice(0, -4).toLowerCase()}/`, [`src/content/service/${f}`]);
}

// https://astro.build/config
export default defineConfig({
  output: "static",
  site: SITE_URL,
  trailingSlash: "always",
  build: { format: "directory" },
  // Astro 7 defaults to "jsx", which can drop spaces between inline elements.
  compressHTML: true,
  // Old .html pages from the previous site, still known to search engines. GitHub
  // Pages can't send real redirects, so these become small forwarding pages.
  // Temporary: review in November 2026 and remove once search engines have moved on.
  redirects: {
    "/new skips.html": "/services/newskips/",
    "/sheeting system.html": "/services/sheetingsystems/",
    "/refurbishment.html": "/services/refurbishment/",
    "/about us.html": "/about/",
    "/ror open.html": "/services/rollonrolloffskips/",
    "/parts.html": "/services/",
    "/shop.html": "/services/",
  },
  integrations: [
    mdx(),
    sitemap({
      serialize(item) {
        const { pathname } = new URL(item.url);
        const match = PRIORITIES.find(([pattern]) => pattern.test(pathname));
        item.priority = match ? match[1] : 0.5;
        item.changefreq = match ? match[2] : "yearly";
        const sources = SOURCES.get(new URL(item.url).pathname);
        const lastmod = sources && lastChanged(sources);
        if (lastmod) item.lastmod = lastmod;
        return item;
      },
    }),
    icon(),
    flattenHtmlRedirects,
  ],
  vite: {
    plugins: [tailwindcss()],
    // Vite 8 targets newer browsers and drops -webkit-backdrop-filter, which Safari
    // before 18 needs for the header blur. Keep the CSS targets Vite 7 used.
    build: { cssTarget: ["chrome111", "edge111", "firefox114", "safari16.4"] },
  },
});
