import { SITEMAP_ORIGIN } from "@/lib/sitemapXml.mjs";

// Public content, CSS, JS (/_next/) and images stay crawlable. Only the JSON API is excluded. Pages that must not be
// indexed (thank-you, submission-error, newsletter token pages) use a noindex meta tag instead of a Disallow, because
// a crawler has to be able to fetch a page to see its noindex.
export default function robots() {
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: ["/api/"] }],
    sitemap: `${SITEMAP_ORIGIN}/sitemap.xml`,
    host: SITEMAP_ORIGIN,
  };
}
