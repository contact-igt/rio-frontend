import { fetchPublishedArticleEntries } from "./blogSitemap.mjs";
import { SITEMAP_ORIGIN, buildUrlset, unavailableResponse, xmlResponse } from "./sitemapXml.mjs";

/**
 * Builds the /sitemap-blogs.xml response from the CRM. Anything other than a complete, confirmed read of the published
 * article list (config error, outage, bad payload, partial pagination, safety cap reached) is a 503 with no-store, so
 * the sitemap is never a misleading empty or truncated 200. `options` exist for tests (fetchImpl, env, maxPages, now, log).
 */
export async function blogSitemapResponse(options = {}) {
  const log = options.log ?? console;
  const result = await fetchPublishedArticleEntries(options);
  if (!result.ok || result.failure || !result.complete) {
    const reason = result.ok ? result.failure : result;
    log.error(`[sitemap-blogs] unavailable (${reason?.kind ?? "incomplete"}): ${reason?.message ?? ""}`);
    return unavailableResponse("Blog sitemap temporarily unavailable");
  }
  const entries = result.entries.map(({ slug, lastModified }) => ({ loc: `${SITEMAP_ORIGIN}/blog/${slug}`, ...(lastModified ? { lastmod: lastModified } : {}) }));
  return xmlResponse(buildUrlset(entries));
}
