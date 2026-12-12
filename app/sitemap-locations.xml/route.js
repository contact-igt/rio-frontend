import { SITEMAP_LOCATIONS, buildUrlset, pathsToEntries, xmlResponse } from "@/lib/sitemapXml.mjs";

// Static route list: only changes on deploy.
export const revalidate = 3600;

export function GET() {
  return xmlResponse(buildUrlset(pathsToEntries(SITEMAP_LOCATIONS)));
}
