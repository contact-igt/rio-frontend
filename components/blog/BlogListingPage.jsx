import { ArrowRight, Search } from "lucide-react";
import SiteFooter from "@/components/shared/SiteFooter";
import { SITE_LINKS } from "@/data/site";
import { SORT_OPTIONS, listingHref } from "@/lib/blogApi.mjs";
import BlogHeader from "./BlogHeader";
import BlogCardImage from "./BlogCardImage";
import styles from "./styles.module.css";

const dateFormat = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata" });

function formatDate(iso) {
  if (!iso) return null;
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? null : dateFormat.format(date);
}

function BlogCard({ post }) {
  const date = formatDate(post.publishedAt);
  const href = `/blog/${post.slug}`;
  return (
    <article className={styles.card}>
      <div className={styles.cardMedia}><BlogCardImage image={post.image} title={post.title} /></div>
      <div className={styles.cardBody}>
        <div className={styles.meta}>
          {date && <time dateTime={post.publishedAt}>{date}</time>}
          {post.author && date && <span aria-hidden="true">·</span>}
          {post.author && <span>{post.author}</span>}
        </div>
        <h2 className={styles.cardTitle}><a className={styles.cardLink} href={href}>{post.title}</a></h2>
        {post.excerpt && <p className={styles.excerpt}>{post.excerpt}</p>}
        <span className={styles.readMore}>Read Article <ArrowRight size={17} strokeWidth={2} /></span>
      </div>
    </article>
  );
}

function Pagination({ pagination, params }) {
  if (pagination.totalPages <= 1) return null;
  const link = (page) => listingHref({ ...params, page });
  return (
    <nav className={styles.pagination} aria-label="Blog pages">
      {pagination.hasPrevious ? <a className={styles.pageButton} href={link(pagination.page - 1)} rel="prev">← Previous</a> : <span />}
      <span className={styles.pageInfo}>Page {pagination.page} of {pagination.totalPages}</span>
      {pagination.hasNext ? <a className={styles.pageButton} href={link(pagination.page + 1)} rel="next">Next <ArrowRight size={16} /></a> : <span />}
    </nav>
  );
}

function StateMessage({ title, children, action }) {
  return <div className={styles.state} role="status"><h2>{title}</h2><p>{children}</p>{action}</div>;
}

export default function BlogListingPage({ result }) {
  const { params } = result;
  let body;
  if (!result.ok) {
    body = <StateMessage title="Articles are unavailable right now" action={<a className={styles.stateAction} href={listingHref(params)}>Try again</a>}>We couldn't load our articles at the moment. Please try again shortly.</StateMessage>;
  } else if (result.items.length === 0) {
    body = params.q ? (
      <StateMessage title="No articles found" action={<a className={styles.stateAction} href="/blog">Clear search</a>}>Nothing matched “{params.q}”. Try a different keyword.</StateMessage>
    ) : params.page > 1 ? (
      <StateMessage title="No more articles" action={<a className={styles.stateAction} href="/blog">Back to first page</a>}>There are no articles on this page.</StateMessage>
    ) : <StateMessage title="No articles yet">We haven't published any articles yet. Please check back soon.</StateMessage>;
  } else {
    body = <><div className={styles.grid}>{result.items.map((post) => <BlogCard key={post.id} post={post} />)}</div><Pagination pagination={result.pagination} params={params} /></>;
  }

  return (
    <div className={`rio ${styles.page}`}>
      <BlogHeader />
      <main>
        <section className={styles.hero}>
          <div className={styles.container}>
            <div className={styles.heroContent}>
              <span className={styles.eyebrow}><span aria-hidden="true" />RIO HEALTH JOURNAL</span>
              <h1>Health Articles &amp; Updates</h1>
              <p>Trusted health insights for women, children and healthier families.</p>
            </div>
          </div>
        </section>
        <section className={styles.listing}>
          <div className={styles.container}>
            <form className={styles.search} action="/blog" method="get" role="search">
              <label className={styles.searchInput}><Search size={19} aria-hidden="true" /><input type="search" name="q" defaultValue={params.q} maxLength={120} placeholder="Search articles" aria-label="Search articles" /></label>
              <select name="sort" defaultValue={params.sort} aria-label="Sort articles">
                {Object.entries(SORT_OPTIONS).map(([key, option]) => <option key={key} value={key}>{option.label}</option>)}
              </select>
              <button type="submit">Search</button>
            </form>
            <div className={styles.sectionHeading}><h2>Latest Articles</h2><p>{result.ok ? <><strong>{result.pagination.totalItems}</strong> {result.pagination.totalItems === 1 ? "article" : "articles"}{params.q ? <> for “{params.q}”</> : null}</> : "Articles"}</p></div>
            {body}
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

