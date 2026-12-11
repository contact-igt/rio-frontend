"use client";

import { useState } from "react";
import { CATEGORIES, NEWS_ITEMS } from "@/data/newsAchievements";
import NewsCard from "./NewsCard";
import styles from "./news.module.css";

export default function NewsFilterGrid() {
  const [active, setActive] = useState("all");
  const shown = NEWS_ITEMS.filter((item) => active === "all" || item.category === active);
  return (
    <>
      <div className={styles.filters} role="group" aria-label="Filter by category">
        {CATEGORIES.map((category) => (
          <button key={category.id} type="button" className={styles.chip} aria-pressed={active === category.id} onClick={() => setActive(category.id)}>
            {category.label}
          </button>
        ))}
      </div>
      <ul className={styles.grid}>
        {shown.map((item) => <li key={item.id}><NewsCard item={item} /></li>)}
      </ul>
    </>
  );
}
