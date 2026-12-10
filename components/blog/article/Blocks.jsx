import SafeImage from "./SafeImage";
import ShareBar from "./ShareBar";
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
        {model.items.map((item, index) => <li key={index}><span aria-hidden="true">✓</span>{item}</li>)}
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
        <p>“{model.quote}”</p>
      </blockquote>
      {model.name || model.role ? (
        <footer>
          <div className={styles.avatar}>
            {model.image ? <SafeImage image={model.image} alt={model.image.alt || model.name || "Medical expert"} /> : <span aria-hidden="true">{initials || "Dr"}</span>}
          </div>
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
      <div className={styles.faq}>
        {model.items.map((item, index) => (
          <details key={index} open={defaultOpen === "first" && index === 0}>
            <summary>{item.question}</summary>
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
      <strong>Medical disclaimer: </strong>{text}
    </aside>
  );
}

export function DataTable({ model, variant = "striped", headerStyle = "brand_sky", alignment = "left" }) {
  return (
    <section className={styles.block}>
      {model.heading ? <h2 className={styles.blockHeading}>{model.heading}</h2> : null}
      {model.content ? <p className={styles.tableIntro}>{model.content}</p> : null}
      <div className={styles.tableWrap}>
        <table className={styles.table} data-variant={variant} data-header={headerStyle} data-align={alignment}>
          <thead><tr>{model.headers.map((header, index) => <th key={index} scope="col">{header}</th>)}</tr></thead>
          <tbody>{model.rows.map((row, rowIndex) => <tr key={rowIndex}>{row.map((cell, cellIndex) => <td key={cellIndex}>{cell}</td>)}</tr>)}</tbody>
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
