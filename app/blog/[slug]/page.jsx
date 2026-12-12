import { notFound } from "next/navigation";
import BlogArticlePage, { BlogArticleUnavailable } from "@/components/blog/BlogArticlePage";
import { fetchBlogDetail, fetchBlogList, normalizeSlug } from "@/lib/blogApi.mjs";
import { buildArticleModel, needsPublicBlogSummaries } from "@/lib/blogArticle.mjs";
import { buildArticleMetadata } from "@/lib/blogSeo.mjs";
import { buildArticleJsonLd, serializeJsonLd } from "@/lib/blogJsonLd.mjs";
import { SITE_URL } from "@/lib/siteUrl";

// Dynamic: the article is fetched per request (the upstream fetch is cached per tenant + slug and revalidated).
export const dynamic = "force-dynamic";

export async function generateMetadata({ params }) {
  const result = await fetchBlogDetail(params.slug);
  if (!result.ok) return { title: "Article — Rio Children's Hospital", robots: { index: false, follow: false } };
  return buildArticleMetadata(result.article);
}

export default async function Page({ params }) {
  const slug = normalizeSlug(params.slug);
  const result = await fetchBlogDetail(params.slug);
  if (!result.ok) {
    if (result.kind === "not_found") notFound();
    return <BlogArticleUnavailable slug={slug ?? ""} />;
  }
  let publicData = {};
  if (needsPublicBlogSummaries(result.article)) {
    const summaries = await fetchBlogList({ page: 1, sort: "newest" }, { limit: 100 });
    if (summaries.ok) publicData = { recentBlogs: summaries.items.map((item) => ({ ...item, image: null })) };
  }
  const jsonLd = serializeJsonLd(buildArticleJsonLd(result.article, SITE_URL));
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd }} />
      <BlogArticlePage model={buildArticleModel(result.article, publicData)} />
    </>
  );
}
