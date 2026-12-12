import { CHILD_SITEMAPS, SITEMAP_ORIGIN, buildSitemapIndex, xmlResponse } from "@/lib/sitemapXml.mjs";

// Sitemap index. Static content: built once, revalidated hourly.
export const revalidate = 3600;

export function GET() {
  return xmlResponse(buildSitemapIndex(CHILD_SITEMAPS.map((path) => `${SITEMAP_ORIGIN}${path}`)));
}
