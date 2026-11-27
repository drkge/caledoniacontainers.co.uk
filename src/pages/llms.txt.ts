import type { APIRoute } from "astro";
import { getCollection } from "astro:content";
import { BUSINESS, OUR_SITES, SITE_DESCRIPTION, SITE_URL } from "@/consts";

// A plain-text index of the site for AI assistants and answer engines (https://llmstxt.org).
export const GET: APIRoute = async () => {
  const services = (await getCollection("service")).sort((a, b) => a.data.order - b.data.order);
  const body = [
    `# ${BUSINESS.name}`,
    "",
    `> ${SITE_DESCRIPTION}`,
    "",
    "## Key facts",
    "",
    `- ${BUSINESS.legalName} builds, repairs and refurbishes skips and waste containers at ${BUSINESS.addressLines.join(", ")}.`,
    `- Serves ${BUSINESS.areaServed.join(", ")}.`,
    `- Phone: ${BUSINESS.telephoneDisplay}. Email: ${BUSINESS.email}.`,
    "",
    "## Services",
    "",
    ...services.map((service) => `- [${service.data.title}](${SITE_URL}/services/${service.id}/): ${service.data.description}`),
    "",
    "## Company",
    "",
    `- [About](${SITE_URL}/about/)`,
    `- [Contact and directions](${SITE_URL}/contact/)`,
    "",
    "## Related sites",
    "",
    ...OUR_SITES.filter((site) => !site.href.startsWith(SITE_URL)).map((site) => `- [${site.name}](${site.href}): ${site.blurb}.`),
    "",
  ].join("\n");
  return new Response(body, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
};
