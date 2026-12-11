"use client";

import { useEffect, useState } from "react";
import styles from "./TypewriterPlace.module.css";

// Madurai stays first: it is what the server renders and search engines read.
const PLACES = ["Madurai", "Dindigul", "Thanjavur", "South Tamil Nadu"];
const TYPE_MS = 110;
const DELETE_MS = 60;
const HOLD_MS = 1800;

export default function TypewriterPlace() {
  const [index, setIndex] = useState(0);
  const [length, setLength] = useState(PLACES[0].length);
  const [deleting, setDeleting] = useState(false);
  const place = PLACES[index];

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const full = !deleting && length === place.length;
    const timer = setTimeout(() => {
      if (full) setDeleting(true);
      else if (deleting && length === 0) {
        setDeleting(false);
        setIndex((i) => (i + 1) % PLACES.length);
      } else setLength((n) => n + (deleting ? -1 : 1));
    }, full ? HOLD_MS : deleting ? DELETE_MS : TYPE_MS);

    return () => clearTimeout(timer);
  }, [place, length, deleting]);

  return (
    <span className={styles.slot}>
      <span className={styles.word}>{place.slice(0, length)}</span>
    </span>
  );
}
