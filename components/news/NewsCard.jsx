import { CATEGORIES } from "@/data/newsAchievements";
import styles from "./news.module.css";

const LABELS = Object.fromEntries(CATEGORIES.map((c) => [c.id, c.label]));

const ICONS = {
  award: <><circle cx="12" cy="9" r="6" /><path d="m8.5 14 -1.5 8 5 -3 5 3 -1.5 -8" /></>,
  news: <><path d="M4 5h13a2 2 0 0 1 2 2v12H6a2 2 0 0 1 -2 -2z" /><path d="M19 9h2v8a2 2 0 0 1 -2 2" /><path d="M8 9h7M8 13h7M8 16h4" /></>,
  document: <><path d="M7 3h7l5 5v13H7z" /><path d="M14 3v5h5M10 13h6M10 17h6" /></>,
  video: <><rect x="3" y="5" width="18" height="14" rx="3" /><path d="m10 9 5 3 -5 3z" /></>,
};

function Media({ item }) {
  const { image } = item;
  if (image) {
    return (
      <div className={`${styles.media} ${image.fit === "contain" ? styles.mediaContain : ""} ${image.round ? styles.mediaRound : ""}`}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={image.src} alt={image.alt} loading="lazy" decoding="async" />
        {item.video ? <span className={styles.play} aria-hidden="true">▶</span> : null}
      </div>
    );
  }
  // No authentic image: one consistent source-based fallback (icon + publication name).
  return (
    <div className={`${styles.media} ${styles.mediaFallback}`} aria-hidden="true">
      <svg viewBox="0 0 24 24" width="34" height="34" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">{ICONS[item.icon] ?? ICONS.news}</svg>
      <span>{item.source}</span>
    </div>
  );
}

/** One card, one anchor: the whole card is the link (no nested anchors; the CTA is styled text inside it). */
export default function NewsCard({ item }) {
  return (
    <article id={item.id} className={styles.cardWrap} data-category={item.category}>
      <a className={styles.card} href={item.url} target="_blank" rel="noopener noreferrer">
        <Media item={item} />
        <div className={styles.cardBody}>
          <span className={styles.tag} data-category={item.category}>{LABELS[item.category]}</span>
          <h3 className={styles.cardTitle}>{item.title}</h3>
          <p className={styles.desc}>{item.description}</p>
          <p className={styles.meta}>
            <span>{item.source}</span>
            {item.dateLabel ? <span>{item.dateLabel}</span> : null}
          </p>
          <span className={styles.cta}>{item.cta} <span aria-hidden="true">→</span><span className={styles.srOnly}> (opens in a new tab)</span></span>
        </div>
      </a>
    </article>
  );
}
