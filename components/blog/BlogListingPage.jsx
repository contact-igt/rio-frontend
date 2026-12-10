import SiteFooter from "@/components/shared/SiteFooter";
import { SITE_LINKS } from "@/data/site";
import { SORT_OPTIONS, listingHref } from "@/lib/blogApi.mjs";
import BlogHeader from "./BlogHeader";
import BlogCardImage from "./BlogCardImage";
import NewsletterForm from "@/components/newsletter/NewsletterForm";
import styles from "./styles.module.css";

const dateFormat = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata" });

function formatDate(iso) {
  return iso ? dateFormat.format(new Date(iso)) : null;
}

function BlogCard({ post }) {
  const date = formatDate(post.publishedAt);
  return (
    <article className={styles.card}>
      <a className={styles.cardMedia} href={`/blog/${post.slug}`} tabIndex={-1} aria-hidden="true">
        <BlogCardImage image={post.image} title={post.title} />
      </a>
      <div className={styles.cardBody}>
        <h2 className={styles.cardTitle}>
          <a href={`/blog/${post.slug}`}>{post.title}</a>
        </h2>
        {post.excerpt && <p className={styles.excerpt}>{post.excerpt}</p>}
        <div className={styles.meta}>
          {post.author && <span>{post.author}</span>}
          {post.author && date && <span aria-hidden="true">·</span>}
          {date && <time dateTime={post.publishedAt}>{date}</time>}
        </div>
      </div>
    </article>
  );
}

function Pagination({ pagination, params }) {
  if (pagination.totalPages <= 1) return null;
  const link = (page) => listingHref({ ...params, page });
  return (
    <nav className={styles.pagination} aria-label="Blog pages">
      {pagination.hasPrevious ? <a className="btn btn-line btn-sm" href={link(pagination.page - 1)} rel="prev">← Previous</a> : <span />}
      <span className={styles.pageInfo}>Page {pagination.page} of {pagination.totalPages}</span>
      {pagination.hasNext ? <a className="btn btn-line btn-sm" href={link(pagination.page + 1)} rel="next">Next →</a> : <span />}
    </nav>
  );
}

function StateMessage({ title, children, action }) {
  return (
    <div className={styles.state} role="status">
      <h2>{title}</h2>
      <p>{children}</p>
      {action}
    </div>
  );
}

export default function BlogListingPage({ result }) {
  const { params } = result;
  let body;
  if (!result.ok) {
    body = (
      <StateMessage title="Articles are unavailable right now" action={<a className="btn btn-coral btn-sm" href={listingHref(params)}>Try again</a>}>
        We couldn't load our articles at the moment. Please try again shortly.
      </StateMessage>
    );
  } else if (result.items.length === 0) {
    body = params.q ? (
      <StateMessage title="No articles found" action={<a className="btn btn-line btn-sm" href="/blog">Clear search</a>}>
        Nothing matched “{params.q}”. Try a different keyword.
      </StateMessage>
    ) : params.page > 1 ? (
      <StateMessage title="No more articles" action={<a className="btn btn-line btn-sm" href="/blog">Back to first page</a>}>
        There are no articles on this page.
      </StateMessage>
    ) : (
      <StateMessage title="No articles yet">We haven't published any articles yet. Please check back soon.</StateMessage>
    );
  } else {
    body = (
      <>
        <p className={styles.count}>
          {result.pagination.totalItems} {result.pagination.totalItems === 1 ? "article" : "articles"}
          {params.q ? <> for “{params.q}”</> : null}
        </p>
        <div className={styles.grid}>
          {result.items.map((post) => <BlogCard key={post.id} post={post} />)}
        </div>
        <Pagination pagination={result.pagination} params={params} />
      </>
    );
  }

  return (
    <div className={`rio ${styles.page}`}>
      <BlogHeader />
      <main>
        <section className={styles.hero}>
          <div className="wrap">
            <span className="eyebrow"><i className="ey-dot" />Rio Blog</span>
            <h1>Health Articles &amp; Updates</h1>
            <p className="lede">Insights and guidance from the specialists at Rio Children's Hospital.</p>
            <form className={styles.search} action="/blog" method="get" role="search">
              <input type="search" name="q" defaultValue={params.q} maxLength={120} placeholder="Search articles…" aria-label="Search articles" />
              <select name="sort" defaultValue={params.sort} aria-label="Sort articles">
                {Object.entries(SORT_OPTIONS).map(([key, option]) => <option key={key} value={key}>{option.label}</option>)}
              </select>
              <button type="submit" className="btn btn-coral btn-sm">Search</button>
            </form>
          </div>
        </section>
        <section className={styles.listing}>
          <div className="wrap">{body}</div>
        </section>
        <section className={styles.subscribe}>
          <div className="wrap"><NewsletterForm source="blog_listing" /></div>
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
