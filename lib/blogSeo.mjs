const SITE_NAME = "Rio Children's Hospital";

const clip = (value, max) => (value.length <= max ? value : `${value.slice(0, max - 1).trimEnd()}…`);

/**
 * Next.js metadata for an article, from the published SEO fields. The canonical URL is always this site's own
 * /blog/{slug} (resolved against metadataBase); the CRM's canonical_url is never used, because the RIO website is the
 * public home of this content. Open Graph image = featured image hero variant.
 */
export function buildArticleMetadata(article) {
  const title = clip(article.seo.title ?? article.title, 70);
  const description = clip(article.seo.description ?? article.excerpt ?? `Read "${article.title}" from ${SITE_NAME}.`, 170);
  const path = `/blog/${article.slug}`;
  const image = article.image
    ? [{ url: article.image.url, ...(article.image.width ? { width: article.image.width } : {}), ...(article.image.height ? { height: article.image.height } : {}), alt: article.image.alt || article.title }]
    : undefined;
  return {
    title: `${title} — ${SITE_NAME}`,
    description,
    alternates: { canonical: path },
    openGraph: {
      type: "article",
      title,
      description,
      url: path,
      siteName: SITE_NAME,
      ...(article.publishedAt ? { publishedTime: article.publishedAt } : {}),
      ...(article.updatedAt ? { modifiedTime: article.updatedAt } : {}),
      ...(article.author ? { authors: [article.author] } : {}),
      ...(image ? { images: image } : {}),
    },
    twitter: { card: image ? "summary_large_image" : "summary", title, description, ...(image ? { images: [image[0].url] } : {}) },
  };
}

/**
 * Listing metadata. /blog and /blog?page=N are indexable and self-canonical; search/sort views and failed loads are
 * noindex so thin or error pages never enter the index.
 */
export function buildListingMetadata(params, loaded) {
  const title = `Blog — ${SITE_NAME}`;
  const description = "Health articles and updates from the specialists at Rio Children's Hospital.";
  const filtered = Boolean(params.q) || params.sort !== "newest";
  const path = params.page > 1 && !filtered ? `/blog?page=${params.page}` : "/blog";
  return {
    title,
    description,
    alternates: { canonical: path },
    robots: filtered || !loaded ? { index: false, follow: true } : { index: true, follow: true },
    openGraph: { type: "website", title, description, url: path, siteName: SITE_NAME },
    twitter: { card: "summary", title, description },
  };
}
