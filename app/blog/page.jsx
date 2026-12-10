import BlogListingPage from "@/components/blog/BlogListingPage";
import { fetchBlogList, parseListParams } from "@/lib/blogApi.mjs";
import { buildListingMetadata } from "@/lib/blogSeo.mjs";

// Rendered per request because the listing depends on ?page, ?q and ?sort. Upstream data is cached by fetch().
export const dynamic = "force-dynamic";

export async function generateMetadata({ searchParams }) {
  const params = parseListParams(searchParams ?? {});
  // Only index the plain listing and its pagination; skip when the API could not be read (fetch() is de-duplicated).
  const result = await fetchBlogList(searchParams ?? {});
  return buildListingMetadata(params, result.ok);
}

export default async function Page({ searchParams }) {
  const result = await fetchBlogList(searchParams ?? {});
  return <BlogListingPage result={result} />;
}
