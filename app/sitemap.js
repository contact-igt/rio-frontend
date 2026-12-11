import { SITE_URL } from "@/lib/siteUrl";
import { composeSitemap, fetchPublishedArticleEntries } from "@/lib/blogSitemap.mjs";

// Rendered per request so an API outage is never frozen into a cached sitemap. Upstream article data is cached for an
// hour by fetch(), so crawlers hitting this route do not translate into backend traffic.
export const dynamic = "force-dynamic";

const paths = [
  "",
  "/about",
  "/about/chairman",
  "/about/management",
  "/book-appointment",
  "/book-emergency",
  "/book-vaccine",
  "/childrens-hospital-madurai",
  "/womens-hospital-madurai",
  "/contact",
  "/doctors",
  "/facilities",
  "/paediatric-super-specialities",
  "/services/emergency",
  "/services/fertility-ivf",
  "/services/fetal-medicine",
  "/services/general-paediatrics",
  "/services/gynaecology",
  "/services/high-risk-pregnancy",
  "/services/human-milk-bank",
  "/services/maternity",
  "/services/nicu",
  "/services/picu",
  "/services/vaccination",
  "/treatments",
  "/blog",
  "/news-and-achievements",
];

export default async function sitemap() {
  const articles = await fetchPublishedArticleEntries();
  const { entries, warning } = composeSitemap({ siteUrl: SITE_URL, paths, articles });
  if (warning) console.warn(`[sitemap] ${warning}`);
  return entries;
}
