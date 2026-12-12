import SafeImage from "./SafeImage";
import ShareBar from "./ShareBar";
import RelatedBlogsTabs from "./RelatedBlogsTabs";
import { Check, Info, Quote } from "lucide-react";
import { formatDate } from "@/lib/blogFormat.mjs";
import styles from "./article.module.css";

/** Sanitized HTML produced by lib/blogHtml.mjs (allowlist) — the only place article HTML is injected. */
export function Prose({ html, size = "medium", relaxed = true, id }) {
  return <div id={id} className={styles.prose} data-size={size} data-relaxed={relaxed ? "true" : "false"} dangerouslySetInnerHTML={{ __html: html }} />;
}

export function Takeaways({ model, variant = "soft", columns = "one", id }) {
  return (
    <section id={id} className={styles.takeaways} data-variant={variant}>
      <h2>{model.heading}</h2>
      <ul data-columns={columns}>
        {model.items.map((item, index) => <li key={index}><Check size={18} strokeWidth={2.5} aria-hidden="true" />{item}</li>)}
      </ul>
    </section>
  );
}

export function Comparison({ model, columns = "three", ratio = "landscape", id }) {
  return (
    <section id={id} className={styles.block}>
      <h2 className={styles.blockHeading}>{model.heading}</h2>
      <div className={styles.cards} data-columns={columns}>
        {model.items.map((item, index) => (
          <article key={index} className={styles.card}>
            {item.image ? <div className={styles.cardMedia} data-ratio={ratio}><SafeImage image={item.image} alt={item.image.alt || item.title} /></div> : null}
            <div className={styles.cardBody}>
              {item.title ? <h3>{item.title}</h3> : null}
              {item.description ? <p>{item.description}</p> : null}
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}

export function Numbered({ model, style = "circle", id }) {
  return (
    <section id={id} className={styles.block}>
      {model.heading ? <h2 className={styles.blockHeading}>{model.heading}</h2> : null}
      <ol className={styles.numbered} data-style={style}>
        {model.items.map((item, index) => (
          <li key={index}>
            <span className={styles.number} aria-hidden="true">{index + 1}</span>
            <div>
              {item.title ? <h3>{item.title}</h3> : null}
              {item.description ? <p>{item.description}</p> : null}
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}

export function Expert({ model, orientation = "horizontal", background = "soft", id }) {
  const initials = model.name.split(/\s+/).filter(Boolean).slice(0, 2).map((word) => word[0]).join("").toUpperCase();
  return (
    <section id={id} className={styles.expert} data-orientation={orientation} data-background={background}>
      <blockquote>
        <Quote className={styles.quoteIcon} size={22} aria-hidden="true" />
        <p>“{model.quote}”</p>
      </blockquote>
      {model.name || model.role ? (
        <footer>
          {model.image || model.name ? <div className={styles.avatar}>
            {model.image ? <SafeImage image={model.image} alt={model.image.alt || model.name || "Medical expert"} /> : <span aria-hidden="true">{initials}</span>}
          </div> : null}
          <div>
            {model.name ? <strong>{model.name}</strong> : null}
            {model.role ? <span>{model.role}</span> : null}
            {model.profileUrl ? <a href={model.profileUrl} target="_blank" rel="noopener noreferrer">View profile →</a> : null}
          </div>
        </footer>
      ) : null}
    </section>
  );
}

export function Cta({ model, style = "navy", layout = "inline", id }) {
  const external = (url) => (/^https?:/i.test(url) ? { target: "_blank", rel: "noopener noreferrer" } : {});
  return (
    <section id={id} className={styles.cta} data-style={style}>
      {model.heading ? <h2>{model.heading}</h2> : null}
      {model.description ? <p>{model.description}</p> : null}
      {model.primary || model.secondary ? (
        <div className={styles.ctaButtons} data-layout={layout}>
          {model.primary ? <a className={styles.ctaPrimary} href={model.primary.url} {...external(model.primary.url)}>{model.primary.label}</a> : null}
          {model.secondary ? <a className={styles.ctaSecondary} href={model.secondary.url} {...external(model.secondary.url)}>{model.secondary.label}</a> : null}
        </div>
      ) : null}
    </section>
  );
}

export function Faq({ model, layout = "accordion", defaultOpen = "first", id }) {
  if (layout === "qa_list") {
    return (
      <section id={id} className={styles.block}>
        <h2 className={styles.blockHeading}>{model.heading}</h2>
        <div className={styles.qaList}>
          {model.items.map((item, index) => (
            <div key={index}>
              <h3>{/^q\.?\s*\d+/i.test(item.question) ? item.question : `Q.${index + 1}. ${item.question}`}</h3>
              <p>{item.answer}</p>
            </div>
          ))}
        </div>
      </section>
    );
  }
  return (
    <section id={id} className={styles.block}>
      <h2 className={styles.blockHeading}>{model.heading}</h2>
      <div className={styles.faq} data-layout={layout}>
        {model.items.map((item, index) => (
          <details key={index} open={defaultOpen === "first" && index === 0}>
            <summary><span>{item.question}</span><span className={styles.faqIcon} aria-hidden="true" /></summary>
            <p>{item.answer}</p>
          </details>
        ))}
      </div>
    </section>
  );
}

export function Disclaimer({ text, variant = "standard" }) {
  return (
    <aside className={styles.disclaimer} data-variant={variant}>
      <Info className={styles.disclaimerIcon} size={18} aria-hidden="true" />
      <div><strong>Medical disclaimer: </strong>{text}</div>
    </aside>
  );
}

export function DataTable({ model, variant = "striped", headerStyle = "brand_sky", alignment = "left", maxRows = 50, maxColumns = 10 }) {
  const headers = model.headers.slice(0, maxColumns);
  const rows = model.rows.slice(0, maxRows).map((row) => row.slice(0, headers.length));
  return (
    <section className={styles.block}>
      {model.heading ? <h2 className={styles.blockHeading}>{model.heading}</h2> : null}
      {model.content ? <p className={styles.tableIntro}>{model.content}</p> : null}
      <div className={styles.tableWrap}>
        <table className={styles.table} data-variant={variant} data-header={headerStyle} data-align={alignment}>
          <thead><tr>{headers.map((header, index) => <th key={index} scope="col">{header}</th>)}</tr></thead>
          <tbody>{rows.map((row, rowIndex) => <tr key={rowIndex}>{row.map((cell, cellIndex) => <td key={cellIndex}>{cell}</td>)}</tr>)}</tbody>
        </table>
      </div>
    </section>
  );
}

export function Share({ title, align }) {
  return <ShareBar title={title} align={align} />;
}

export function TocList({ items, activeLabel = "In this article" }) {
  if (!items.length) return null;
  return (
    <nav className={styles.toc} aria-label={activeLabel}>
      <h2>{activeLabel}</h2>
      <ul>
        {items.map((item) => <li key={item.id} data-level={item.level}><a href={`#${item.id}`}>{item.text}</a></li>)}
      </ul>
    </nav>
  );
}

export function AppointmentCard({ heading, description, actions }) {
  if (!actions.length) return null;
  return (
    <section className={styles.appointment}>
      <h2>{heading}</h2>
      {description ? <p>{description}</p> : null}
      <div>
        {actions.map((action, index) => (
          <a key={action.label} className={index === 0 ? styles.ctaPrimary : styles.ctaOutline} href={action.url} {...(/^https?:/i.test(action.url) ? { target: "_blank", rel: "noopener noreferrer" } : {})}>{action.label}</a>
        ))}
      </div>
    </section>
  );
}

export function BlogCategoryList({ items = [], heading = "Categories", maxItems = 8, showCount = false }) {
  const categories = items.filter((item) => item && typeof item.name === "string" && item.name.trim()).slice(0, maxItems);
  if (!categories.length) return null;
  return <section className={styles.categoryList}>
    <h2>{heading}</h2>
    <ul>{categories.map((item) => <li key={item.slug || item.name}>
      <span>{item.name}</span>{showCount && Number.isFinite(item.count) ? <span>{item.count}</span> : null}
    </li>)}</ul>
  </section>;
}

export function RelatedBlogList({ items = [], recentItems = [], relatedItems = [], mode = "recent", heading, maxItems = 4, showImage = true, showDate = true, currentSlug }) {
  const valid = (list) => list.filter((item) => item && /^[a-z0-9]+(?:-[a-z0-9]+)*$/i.test(item.slug || "") && item.slug !== currentSlug && item.title).slice(0, maxItems);
  const recent = valid(recentItems);
  const related = valid(relatedItems);
  if (mode === "tabs") return <RelatedBlogsTabs recentItems={recent} relatedItems={related} heading={heading} showImage={showImage} showDate={showDate} />;
  const sections = [[heading || (mode === "related" ? "Related articles" : "Recent articles"), valid(items)]];
  if (!sections.some(([, articles]) => articles.length)) return null;
  return <section className={styles.relatedBlogs}>
    {heading && mode === "tabs" ? <h2>{heading}</h2> : null}
    <div className={styles.relatedColumns}>
      {sections.filter(([, articles]) => articles.length).map(([label, articles]) => <div key={label}>
        {mode === "tabs" ? <h3>{label}</h3> : null}
        <ul>{articles.map((item) => <li key={item.slug}>
          {showImage && item.image ? <SafeImage image={item.image} alt={item.image.alt || ""} /> : null}
          <div><a href={`/blog/${encodeURIComponent(item.slug)}`}>{item.title}</a>{showDate && item.publishedAt ? <time dateTime={item.publishedAt}>{formatDate(item.publishedAt)}</time> : null}</div>
        </li>)}</ul>
      </div>)}
    </div>
  </section>;
}
