import { BlogArticleNotFound } from "@/components/blog/BlogArticlePage";

export const metadata = { title: "Article not found — Rio Children's Hospital", robots: { index: false, follow: false } };

export default function NotFound() {
  return <BlogArticleNotFound />;
}
