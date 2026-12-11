import NewsAchievementsPage from "@/components/news/NewsAchievementsPage";
import { NEWS_ITEMS } from "@/data/newsAchievements";
import { NEWS_PAGE_DESCRIPTION, NEWS_PAGE_TITLE, buildNewsJsonLd } from "@/lib/newsAchievementsJsonLd.mjs";
import { serializeJsonLd } from "@/lib/blogJsonLd.mjs";
import { SITE_URL } from "@/lib/siteUrl";

export const metadata = {
  title: NEWS_PAGE_TITLE,
  description: NEWS_PAGE_DESCRIPTION,
  alternates: { canonical: "/news-and-achievements" },
  openGraph: { title: NEWS_PAGE_TITLE, description: NEWS_PAGE_DESCRIPTION, type: "website", url: "/news-and-achievements" },
};

export default function Page() {
  const jsonLd = serializeJsonLd(buildNewsJsonLd(NEWS_ITEMS, SITE_URL));
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd }} />
      <NewsAchievementsPage />
    </>
  );
}
