"use client";

import { useEffect, useRef, useState } from "react";
import styles from "./events.module.css";

const SPEED_PX_PER_S = 55;
const DISMISS_KEY = "rio:event-ticker-dismissed";

function Item({ event, onOpen, hidden }) {
  const tab = hidden ? { tabIndex: -1 } : {};
  const text = event.ticker?.text || event.title;
  if (event.showInPopup) {
    return <button type="button" className={styles.itemLink} onClick={() => onOpen(event.id)} {...tab}>{text}</button>;
  }
  if (event.ticker?.url) {
    return <a className={styles.itemLink} href={event.ticker.url} {...tab}>{text}</a>;
  }
  return <span className={styles.itemText}>{text}</span>;
}

/**
 * Announcement bar above the site header. Seamless right-to-left loop: two identical groups, the track moves by exactly one
 * group width. Hover/focus pauses it; prefers-reduced-motion turns it into a static, user-scrollable line.
 */
export default function EventTicker({ events, ready, reserve, onOpen }) {
  const groupRef = useRef(null);
  const [duration, setDuration] = useState(40);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    try { setDismissed(window.sessionStorage.getItem(DISMISS_KEY) === "1"); } catch { /* ignore */ }
  }, []);

  const key = events.map((e) => e.id).join("|");
  useEffect(() => {
    const el = groupRef.current;
    if (!el) return undefined;
    const measure = () => setDuration(Math.max(18, Math.round(el.scrollWidth / SPEED_PX_PER_S)));
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [key]);

  if (dismissed) return null;
  // Before the client knows the time we keep the bar's height (if something may be promoted) to avoid a layout shift.
  if (ready && events.length === 0) return null;
  if (!ready && !reserve) return null;

  function dismiss() {
    setDismissed(true);
    try { window.sessionStorage.setItem(DISMISS_KEY, "1"); } catch { /* ignore */ }
  }

  return (
    <section className={styles.ticker} aria-label="Announcements">
      <div className={styles.label}>
        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 11v2a1 1 0 0 0 1 1h2l5 4V6L6 10H4a1 1 0 0 0-1 1z" /><path d="M15 9a4 4 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11" /></svg>
        <span>Announcements</span>
      </div>
      <div className={styles.viewport}>
        {ready ? (
          <div className={styles.track} style={{ "--ticker-duration": `${duration}s` }}>
            <ul className={styles.group} ref={groupRef}>
              {events.map((event) => <li key={event.id}><Item event={event} onOpen={onOpen} /></li>)}
            </ul>
            <ul className={`${styles.group} ${styles.clone}`} aria-hidden="true">
              {events.map((event) => <li key={event.id}><Item event={event} onOpen={onOpen} hidden /></li>)}
            </ul>
          </div>
        ) : null}
      </div>
      <button type="button" className={styles.dismiss} onClick={dismiss} aria-label="Dismiss announcements">
        <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" /></svg>
      </button>
    </section>
  );
}
