import SiteFooter from "@/components/shared/SiteFooter";
import { SITE_LINKS } from "@/data/site";
import BlogHeader from "./BlogHeader";
import ArticleRenderer from "./article/Templates";
import styles from "./article/article.module.css";

function Shell({ children }) {
  return (
    <div className="rio">
      <BlogHeader />
      <main>{children}</main>
      <SiteFooter />
      <div className="mbar">
        <a className="btn btn-pink" href={SITE_LINKS.call}>Call</a>
        <a className="btn btn-green" href={SITE_LINKS.whatsapp} target="_blank" rel="noreferrer">WhatsApp</a>
        <a className="btn btn-cta" href="/book-appointment">Book</a>
      </div>
    </div>
  );
}

export default function BlogArticlePage({ model }) {
  return <Shell><ArticleRenderer model={model} /></Shell>;
}

/** Upstream/config failure (not a missing article): shown with a retry link instead of a 404. */
export function BlogArticleUnavailable({ slug }) {
  return (
    <Shell>
      <div className={styles.state} role="status">
        <h1>This article is unavailable right now</h1>
        <p>We couldn't load this article at the moment. Please try again shortly.</p>
        <a className="btn btn-coral btn-sm" href={`/blog/${slug}`}>Try again</a>{" "}
        <a className="btn btn-line btn-sm" href="/blog">All articles</a>
      </div>
    </Shell>
  );
}

export function BlogArticleNotFound() {
  return (
    <Shell>
      <div className={styles.state}>
        <h1>Article not found</h1>
        <p>This article doesn't exist or is no longer published.</p>
        <a className="btn btn-coral btn-sm" href="/blog">Browse all articles</a>
      </div>
    </Shell>
  );
}
