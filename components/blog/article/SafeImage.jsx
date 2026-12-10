"use client";

import { useState } from "react";

/** <img> that hides itself (and shows nothing broken) when the R2/CDN URL fails to load. */
export default function SafeImage({ image, alt, className, priority = false }) {
  const [failed, setFailed] = useState(false);
  if (!image || failed) return null;
  return (
    <img
      className={className}
      src={image.url}
      alt={alt ?? image.alt ?? ""}
      width={image.width || undefined}
      height={image.height || undefined}
      loading={priority ? "eager" : "lazy"}
      fetchPriority={priority ? "high" : undefined}
      decoding="async"
      onError={() => setFailed(true)}
    />
  );
}
