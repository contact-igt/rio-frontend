"use client";

import { useId, useState } from "react";
import { formatDate } from "@/lib/blogFormat.mjs";
import SafeImage from "./SafeImage";
import styles from "./article.module.css";

function ArticleItems({ items, showImage, showDate }) {
  return <ul>{items.map((item) => <li key={item.slug}>
    {showImage && item.image ? <SafeImage image={item.image} alt={item.image.alt || ""} /> : null}
    <div><a href={`/blog/${encodeURIComponent(item.slug)}`}>{item.title}</a>{showDate && item.publishedAt ? <time dateTime={item.publishedAt}>{formatDate(item.publishedAt)}</time> : null}</div>
  </li>)}</ul>;
}

export default function RelatedBlogsTabs({ recentItems, relatedItems, heading, showImage, showDate }) {
  const uid = useId();
  const available = [relatedItems.length ? "related" : null, recentItems.length ? "recent" : null].filter(Boolean);
  const [active, setActive] = useState(available[0] || "recent");
  if (!available.length) return null;

  function onKeyDown(event) {
    if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
    event.preventDefault();
    const current = available.indexOf(active);
    const next = event.key === "Home" ? 0 : event.key === "End" ? available.length - 1
      : (current + (event.key === "ArrowRight" ? 1 : available.length - 1)) % available.length;
    setActive(available[next]);
    document.getElementById(`${uid}-${available[next]}-tab`)?.focus();
  }

  return <section className={styles.relatedBlogs}>
    {heading ? <h2>{heading}</h2> : null}
    <div className={styles.relatedTabList} role="tablist" aria-label={heading || "Article lists"} onKeyDown={onKeyDown}>
      {available.map((key) => <button key={key} id={`${uid}-${key}-tab`} type="button" role="tab" aria-selected={active === key} aria-controls={`${uid}-${key}-panel`} tabIndex={active === key ? 0 : -1} onClick={() => setActive(key)}>
        {key === "related" ? "Related" : "Recent"}
      </button>)}
    </div>
    {available.map((key) => <div key={key} id={`${uid}-${key}-panel`} role="tabpanel" aria-labelledby={`${uid}-${key}-tab`} hidden={active !== key}>
      <ArticleItems items={key === "related" ? relatedItems : recentItems} showImage={showImage} showDate={showDate} />
    </div>)}
  </section>;
}
