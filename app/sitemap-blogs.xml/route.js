import { blogSitemapResponse } from "@/lib/blogSitemapResponse.mjs";

// Rendered per request so a CRM outage is never frozen into a cached response. The upstream article list is cached
// for an hour by fetch() (tag blogs:<client uuid>), and the CDN caches the 200 for an hour, so newly published or
// unpublished articles appear/disappear within ~1-2 hours without any rebuild.
export const dynamic = "force-dynamic";

export function GET() {
  return blogSitemapResponse();
}
