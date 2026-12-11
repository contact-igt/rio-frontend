/** schema.org BreadcrumbList + CollectionPage + ItemList for /news-and-achievements. Built only from the static data file. */
const PATH = "/news-and-achievements";
const abs = (siteUrl, path) => `${siteUrl.replace(/\/+$/, "")}${path}`;

export const NEWS_PAGE_TITLE = "News & Achievements — Rio Children's Hospital, Madurai";
export const NEWS_PAGE_DESCRIPTION = "News coverage, awards and achievements of Rio Children's Hospital, Madurai — milestones in newborn, child and maternal care, with sources.";

export function buildNewsJsonLd(items, siteUrl) {
  const pageUrl = abs(siteUrl, PATH);
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BreadcrumbList",
        "@id": `${pageUrl}#breadcrumb`,
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: abs(siteUrl, "/") },
          { "@type": "ListItem", position: 2, name: "News & Achievements", item: pageUrl },
        ],
      },
      {
        "@type": "CollectionPage",
        "@id": `${pageUrl}#page`,
        url: pageUrl,
        name: NEWS_PAGE_TITLE,
        description: NEWS_PAGE_DESCRIPTION,
        inLanguage: "en-IN",
        isPartOf: { "@type": "WebSite", url: abs(siteUrl, "/") },
        breadcrumb: { "@id": `${pageUrl}#breadcrumb` },
        mainEntity: { "@id": `${pageUrl}#list` },
      },
      {
        "@type": "ItemList",
        "@id": `${pageUrl}#list`,
        numberOfItems: items.length,
        itemListElement: items.map((item, index) => ({
          "@type": "ListItem",
          position: index + 1,
          name: item.title,
          url: item.url ?? `${pageUrl}#${item.id}`,
        })),
      },
    ],
  };
}
