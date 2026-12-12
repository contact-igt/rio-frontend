"use client";

import { useEffect, useRef, useState } from "react";
import { ThumbsDown, ThumbsUp } from "lucide-react";
import styles from "./feedback.module.css";

const DEFAULT_PROMPT = "Was this article helpful?";
const MESSAGES = {
  rate_limited: "Too many attempts. Please wait a few minutes and try again.",
  unavailable: "We couldn't save your feedback right now. Please try again.",
  not_found: "Feedback isn't available for this article.",
  disabled: "Feedback isn't enabled for this article.",
  invalid: "We couldn't record that answer. Please try again.",
};
const storageKey = (slug) => `rio:blog-feedback:${slug}`;
const feedbackSubscribers = new Map();

function subscribeAnswer(slug, callback) {
  const listeners = feedbackSubscribers.get(slug) ?? new Set();
  listeners.add(callback);
  feedbackSubscribers.set(slug, listeners);
  return () => {
    listeners.delete(callback);
    if (!listeners.size) feedbackSubscribers.delete(slug);
  };
}

function publishAnswer(slug, answer) {
  for (const callback of feedbackSubscribers.get(slug) ?? []) callback(answer);
}

function readRemembered(slug) {
  try {
    const value = window.localStorage.getItem(storageKey(slug));
    return value === "yes" || value === "no" ? value : null;
  } catch {
    return null;
  }
}

/**
 * "Was this article helpful?" for the RIO blog. Votes go to this site's own /api/blog/{slug}/feedback proxy, which carries the
 * visitor's own HttpOnly cookie to the CRM. The CRM is the source of truth for one-vote-per-visitor (a repeat vote from the
 * same visitor replaces their earlier answer); this component only adds an in-flight lock and remembers the last answer so a
 * repeat visit shows it. `showSummary` is opt-in per template and loads the public aggregate once.
 */
export default function FeedbackWidget({ slug, prompt, showPrompt = true, showSummary = false }) {
  const busy = useRef(false);
  const [answer, setAnswer] = useState(null); // last confirmed answer
  const [pending, setPending] = useState(null); // answer being sent
  const [error, setError] = useState(null); // { kind, retry }
  const [summary, setSummary] = useState(null);

  useEffect(() => {
    setAnswer(readRemembered(slug));
    return subscribeAnswer(slug, setAnswer);
  }, [slug]);

  async function loadSummary() {
    try {
      const response = await fetch(`/api/blog/${encodeURIComponent(slug)}/feedback-summary`, { cache: "no-store" });
      const result = await response.json().catch(() => ({}));
      if (result.ok && result.summary) setSummary(result.summary);
    } catch { /* the summary is optional */ }
  }
  useEffect(() => { if (showSummary) loadSummary(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [showSummary, slug]);

  async function send(value) {
    if (busy.current) return; // in-flight lock: double clicks and re-renders send one request
    if (value === answer) return; // already recorded; the CRM would only store the same answer again
    busy.current = true;
    setPending(value);
    setError(null);
    try {
      const response = await fetch(`/api/blog/${encodeURIComponent(slug)}/feedback`, { method: "POST", headers: { "Content-Type": "application/json" }, cache: "no-store", credentials: "same-origin", referrerPolicy: "no-referrer", body: JSON.stringify({ response: value }) });
      const result = await response.json().catch(() => ({}));
      if (result.ok) {
        setAnswer(value);
        publishAnswer(slug, value);
        try { window.localStorage.setItem(storageKey(slug), value); } catch { /* private mode */ }
        if (showSummary) loadSummary();
      } else {
        const kind = MESSAGES[result.kind] ? result.kind : "unavailable";
        setError({ kind, value, retry: kind === "unavailable" || kind === "rate_limited" || kind === "invalid" });
      }
    } catch {
      setError({ kind: "unavailable", value, retry: true });
    } finally {
      busy.current = false;
      setPending(null);
    }
  }

  const label = prompt || DEFAULT_PROMPT;
  return (
    <section className={styles.feedback} aria-labelledby={`fb-${slug}`} data-feedback-widget="true" data-state={error ? "error" : answer ? "done" : "idle"}>
      <p id={`fb-${slug}`} className={showPrompt ? styles.prompt : styles.srOnly}>{label}</p>
      <div className={styles.actions} role="group" aria-labelledby={`fb-${slug}`}>
        {["yes", "no"].map((value) => (
          <button key={value} type="button" className={styles.choice} data-choice={value} aria-pressed={answer === value} disabled={pending !== null} aria-busy={pending === value} onClick={() => send(value)}>
            <span aria-hidden="true">{value === "yes" ? <ThumbsUp size={16} /> : <ThumbsDown size={16} />}</span>
            {pending === value ? "Sending…" : value === "yes" ? "Yes" : "No"}
          </button>
        ))}
      </div>
      <div role="status" aria-live="polite" className={styles.status}>
        {error ? (
          <p className={styles.error}>
            {MESSAGES[error.kind]}{" "}
            {error.retry ? <button type="button" className={styles.retry} onClick={() => send(error.value)}>Try again</button> : null}
          </p>
        ) : answer ? (
          <p className={styles.thanks}>Thank you for your feedback.{" "}<span className={styles.hint}>You can change your answer at any time.</span></p>
        ) : null}
      </div>
      {showSummary && summary && summary.total > 0 ? (
        <p className={styles.summary} data-feedback-summary="true">{summary.helpfulPercentage}% of readers found this helpful ({summary.total} {summary.total === 1 ? "response" : "responses"}).</p>
      ) : null}
    </section>
  );
}
