const ORG_NAME = "Rio Children's Hospital";
const absolute = (siteUrl, path) => `${siteUrl.replace(/\/+$/, "")}${path}`;

/**
 * schema.org BlogPosting + BreadcrumbList from the published article. Only fields that exist on the article are emitted:
 * no author, dates, image or reviewer is ever invented. (Reviewer/credential data is intentionally not exposed.)
 */
export function buildArticleJsonLd(article, siteUrl) {
  const url = absolute(siteUrl, `/blog/${article.slug}`);
  const description = article.seo.description ?? article.excerpt ?? undefined;
  const posting = {
    "@type": "BlogPosting",
    "@id": `${url}#article`,
    mainEntityOfPage: { "@type": "WebPage", "@id": url },
    url,
    headline: (article.seo.title ?? article.title).slice(0, 110),
    ...(description ? { description } : {}),
    ...(article.image ? { image: [article.image.url] } : {}),
    ...(article.publishedAt ? { datePublished: article.publishedAt } : {}),
    ...(article.updatedAt ? { dateModified: article.updatedAt } : {}),
    ...(article.author ? { author: { "@type": "Organization", name: article.author, url: absolute(siteUrl, "/") } } : {}),
    publisher: { "@type": "Organization", name: ORG_NAME, url: absolute(siteUrl, "/") },
    inLanguage: "en-IN",
  };
  const breadcrumbs = {
    "@type": "BreadcrumbList",
    "@id": `${url}#breadcrumb`,
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: absolute(siteUrl, "/") },
      { "@type": "ListItem", position: 2, name: "Blog", item: absolute(siteUrl, "/blog") },
      { "@type": "ListItem", position: 3, name: article.title, item: url },
    ],
  };
  return { "@context": "https://schema.org", "@graph": [posting, breadcrumbs] };
}

/** Serializes for an inline <script type="application/ld+json">; "<" is escaped so content can never close the tag. */
export function serializeJsonLd(data) {
  const separators = new RegExp("[" + String.fromCharCode(0x2028, 0x2029) + "]", "g");
  return JSON.stringify(data)
    .replace(/</g, "\\u003c")
    .replace(separators, (c) => "\\u" + c.charCodeAt(0).toString(16));
}
