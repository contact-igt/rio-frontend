import SiteFooter from "@/components/shared/SiteFooter";
import BlogHeader from "@/components/blog/BlogHeader";
import { SITE_LINKS } from "@/data/site";
import NewsFilterGrid from "./NewsFilterGrid";
import styles from "./news.module.css";

export default function NewsAchievementsPage() {
  return (
    <div className={`rio ${styles.page}`}>
      {/* Same shared header; the Blog tab is not highlighted and no News link is added to the navigation. */}
      <BlogHeader blogActive={false} />
      <main>
        <section className={styles.hero}>
          <div className="wrap">
            <nav aria-label="Breadcrumb" className={styles.crumbs}>
              <ol>
                <li><a href="/">Home</a></li>
                <li aria-current="page">News &amp; Achievements</li>
              </ol>
            </nav>
            <span className="eyebrow"><i className="ey-dot" />News &amp; Achievements</span>
            <h1>Recognition for care that reaches families</h1>
            <p className="lede">Coverage, awards and milestones from Rio Children's Hospital, Madurai.</p>
          </div>
        </section>
        <section className={styles.body}>
          <div className="wrap">
            <NewsFilterGrid />
          </div>
        </section>
      </main>
      <SiteFooter />
      <div className="mbar">
        <a className="btn btn-pink" href={SITE_LINKS.call}>Call</a>
        <a className="btn btn-green" href={SITE_LINKS.whatsapp} target="_blank" rel="noreferrer">WhatsApp</a>
        <a className="btn btn-cta" href="/book-appointment">Book</a>
      </div>
    </div>
  );
}
