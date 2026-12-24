/**
 * Sitemap building blocks. Page lists are hand-maintained (only routes that exist, return 200, are self-canonical and
 * are indexable); article URLs come from the blog CRM at request time (see blogSitemap.mjs).
 *
 * lastmod is deliberately omitted for static pages: there is no reliable per-page content timestamp, and a fake or
 * "now" value teaches crawlers to ignore the field. Priority / changefreq are ignored by Google and omitted.
 */

/**
 * Sitemap and robots URLs always use the production origin. NEXT_PUBLIC_SITE_URL is deliberately ignored here so a
 * preview/localhost value in the environment can never leak into a sitemap submitted to search engines.
 */
export const SITEMAP_ORIGIN = "https://www.riochildrenshospital.com";

export const SITEMAP_PAGES = [
  "/",
  "/about",
  "/about/chairman",
  "/about/management",
  "/doctors",
  "/facilities",
  "/news-and-achievements",
  "/contact",
  "/privacy-policy",
  "/terms-and-conditions",
  "/blog", // listing page; articles live in sitemap-blogs.xml
];

export const SITEMAP_SERVICES = [
  "/treatments",
  "/paediatric-super-specialities",
  "/services/emergency",
  "/services/fertility-ivf",
  "/services/fetal-medicine",
  "/services/general-paediatrics",
  "/services/gynaecology",
  "/services/high-risk-pregnancy",
  "/services/human-milk-bank", // canonical; /human-milk-bank 301-redirects here
  "/services/maternity",
  "/services/nicu",
  "/services/picu",
  "/services/vaccination",
];

export const SITEMAP_LOCATIONS = ["/childrens-hospital-madurai", "/womens-hospital-madurai"];

/** Child sitemaps referenced by the index, in order. */
export const CHILD_SITEMAPS = ["/sitemap-pages.xml", "/sitemap-services.xml", "/sitemap-locations.xml", "/sitemap-blogs.xml"];

const XML_HEADER = '<?xml version="1.0" encoding="UTF-8"?>\n';

export function escapeXml(value) {
  return String(value).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;" })[c]);
}

export function absoluteUrl(path, origin = SITEMAP_ORIGIN) {
  return `${origin.replace(/\/+$/, "")}${path}`;
}

/** @param {{ loc: string, lastmod?: Date }[]} entries */
export function buildUrlset(entries) {
  const body = entries
    .map(({ loc, lastmod }) => `  <url>\n    <loc>${escapeXml(loc)}</loc>${lastmod ? `\n    <lastmod>${lastmod.toISOString()}</lastmod>` : ""}\n  </url>`)
    .join("\n");
  return `${XML_HEADER}<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${body}\n</urlset>\n`;
}

export function buildSitemapIndex(locs) {
  const body = locs.map((loc) => `  <sitemap>\n    <loc>${escapeXml(loc)}</loc>\n  </sitemap>`).join("\n");
  return `${XML_HEADER}<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${body}\n</sitemapindex>\n`;
}

export const pathsToEntries = (paths, origin = SITEMAP_ORIGIN) => paths.map((path) => ({ loc: absoluteUrl(path, origin) }));

const XML_HEADERS = { "Content-Type": "application/xml; charset=utf-8" };

/** Static sitemap: safe to cache at the CDN; it only changes on deploy. */
export function xmlResponse(xml) {
  return new Response(xml, { status: 200, headers: { ...XML_HEADERS, "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=600" } });
}

/** Failure: never cacheable, so a transient CRM outage cannot be frozen in as "no articles". */
export function unavailableResponse(message) {
  return new Response(message, { status: 503, headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store", "Retry-After": "300" } });
}
