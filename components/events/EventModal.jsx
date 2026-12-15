"use client";

import { useEffect, useId, useRef } from "react";
import { formatCompetitionDates, getCta, getEventPhase } from "@/lib/events.mjs";
import styles from "./events.module.css";

// WhatsApp brand glyph (Simple Icons, CC0).
const WHATSAPP_PATH = "M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z";

const FOCUSABLE = 'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])';

/** Generic event pop-up driven entirely by an event configuration entry. */
export default function EventModal({ event, now, onClose }) {
  const dialogRef = useRef(null);
  const titleId = useId();
  const phase = getEventPhase(event, now);
  const cta = getCta(event, now);
  const dates = formatCompetitionDates(event);

  useEffect(() => {
    const previous = document.activeElement;
    const { body, documentElement } = document;
    const scrollbar = window.innerWidth - documentElement.clientWidth;
    const saved = { overflow: body.style.overflow, paddingRight: body.style.paddingRight };
    body.style.overflow = "hidden";
    if (scrollbar > 0) body.style.paddingRight = `${scrollbar}px`;

    const dialog = dialogRef.current;
    dialog?.focus(); // focus the dialog itself: no stray focus ring for mouse users; the first Tab reaches Close

    function onKeyDown(e) {
      if (e.key === "Escape") { e.stopPropagation(); onClose(); return; }
      if (e.key !== "Tab" || !dialog) return;
      const items = [...dialog.querySelectorAll(FOCUSABLE)].filter((el) => el.offsetParent !== null || el === document.activeElement);
      if (!items.length) { e.preventDefault(); return; }
      const first = items[0];
      const last = items[items.length - 1];
      if (!dialog.contains(document.activeElement)) { e.preventDefault(); first.focus(); }
      else if (document.activeElement === dialog) { e.preventDefault(); (e.shiftKey ? last : first).focus(); }
      else if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
    document.addEventListener("keydown", onKeyDown, true);
    return () => {
      document.removeEventListener("keydown", onKeyDown, true);
      body.style.overflow = saved.overflow;
      body.style.paddingRight = saved.paddingRight;
      if (previous instanceof HTMLElement && document.contains(previous)) previous.focus();
    };
  }, [onClose]);

  const poster = event.poster;
  const prizes = (Array.isArray(event.prizes) ? event.prizes : []).filter((prize) => prize?.label);
  const label = [phase === "upcoming" ? "Upcoming Event" : "Now Open", event.season].filter(Boolean).join(" · ");
  const compactTitle = event.subtitle || event.shortTitle || event.title;
  const phone = event.whatsapp?.number;

  return (
    <div className={styles.backdrop} onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className={styles.modal} role="dialog" aria-modal="true" aria-labelledby={titleId} tabIndex={-1} ref={dialogRef}>
        <div className={styles.head}>
          <span className={styles.chip} data-phase={phase}>{label}</span>
          <button type="button" className={styles.close} onClick={onClose} aria-label="Close">
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" /></svg>
          </button>
        </div>

        {poster?.src ? (
          <div className={styles.poster}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={poster.src} width={poster.width} height={poster.height} alt={poster.alt || event.title} decoding="async" />
          </div>
        ) : null}

        <div className={styles.info}>
          <h2 id={titleId} className={styles.title}>
            {event.titleTa ? <span className={styles.titleTa} lang="ta">{event.titleTa}</span> : null}
            <span className={styles.titleEn}>{event.shortTitle || event.title}</span>
          </h2>
          <p className={styles.compactTitle} aria-hidden="true">{compactTitle}</p>
          {event.description ? <p className={styles.desc}>{event.description}</p> : null}

          {dates ? (
            <div className={styles.dates}>
              <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M16 3v4M8 3v4M3 10h18" /></svg>
              <p><small>Competition period</small>{dates}</p>
            </div>
          ) : null}
          {prizes.length ? (
            <div className={styles.prizes}>
              <small>Prizes</small>
              <ol>{prizes.map((prize, index) => (
                <li key={`${prize.rank || "prize"}-${index}`}>
                  {prize.rank ? <strong>{prize.rank}</strong> : null}
                  <span>{prize.label}</span>
                </li>
              ))}</ol>
            </div>
          ) : null}

          {event.registrationUrl ? (
            <a className={styles.registration} href={event.registrationUrl} target="_blank" rel="noopener noreferrer">
              <span>Register Now</span>
              <svg className={styles.registrationIcon} viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
                <path d="M7 17 17 7M8 7h9v9" />
              </svg>
              <span className={styles.srOnly}> (opens in a new tab)</span>
            </a>
          ) : null}

          {cta ? (
            <div className={styles.action}>
              <a className={styles.cta} href={cta.url} target="_blank" rel="noopener noreferrer">
                <svg className={styles.waIcon} viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" focusable="false"><path fill="#FFFFFF" d={WHATSAPP_PATH} /></svg>
                <span className={styles.ctaText}>
                  {cta.label}
                  {cta.labelTa ? <small lang="ta">{cta.labelTa}</small> : null}
                </span>
                <span className={styles.srOnly}> (opens in a new tab)</span>
              </a>
              {phone ? <p className={styles.phone}>{phone}</p> : null}
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
