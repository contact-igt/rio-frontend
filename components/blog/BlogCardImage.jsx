"use client";

import { useState } from "react";
import styles from "./styles.module.css";

export default function BlogCardImage({ image, title }) {
  const [failed, setFailed] = useState(false);
  if (!image || failed) {
    return (
      <div className={styles.imageFallback} role="img" aria-label="Image unavailable">
        <span aria-hidden="true">Rio</span>
      </div>
    );
  }
  return (
    <img
      className={styles.image}
      src={image.url}
      alt={image.alt || title}
      width={image.width || undefined}
      height={image.height || undefined}
      loading="lazy"
      decoding="async"
      onError={() => setFailed(true)}
    />
  );
}
