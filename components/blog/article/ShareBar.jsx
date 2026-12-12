"use client";

import { useState } from "react";
import { Printer, Share2 } from "lucide-react";
import styles from "./article.module.css";

/** Share / print actions. Only uses the current page URL; no third-party scripts. */
export default function ShareBar({ title, align = "center" }) {
  const [status, setStatus] = useState("");
  const share = async () => {
    const url = window.location.href;
    try {
      if (navigator.share) {
        await navigator.share({ title, url });
        return;
      }
      await navigator.clipboard.writeText(url);
      setStatus("Link copied");
    } catch {
      setStatus("");
    }
  };
  return (
    <div className={styles.share} data-align={align}>
      <span className={styles.shareLabel}>Share this article</span>
      <button type="button" className={styles.shareBtn} onClick={share}><Share2 size={16} aria-hidden="true" />Share</button>
      <button type="button" className={styles.shareBtn} onClick={() => window.print()}><Printer size={16} aria-hidden="true" />Print</button>
      <span role="status" className={styles.shareStatus}>{status}</span>
    </div>
  );
}
