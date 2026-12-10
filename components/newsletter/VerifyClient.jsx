"use client";

import { useEffect, useRef, useState } from "react";
import styles from "./newsletter.module.css";

const COPY = {
  success: { title: "You're subscribed", body: "Thank you! Your email address is confirmed and you'll receive our blog updates.", tone: "ok" },
  invalid: { title: "This link can't be used", body: "It may be invalid, expired, or already used. If you've already confirmed your email, you're all set. Otherwise, please subscribe again to get a new link.", tone: "warn" },
  rate_limited: { title: "Too many attempts", body: "Please wait a few minutes and open the link from your email again.", tone: "warn" },
  unavailable: { title: "We couldn't confirm right now", body: "The service is temporarily unavailable. Please open the link from your email again in a little while.", tone: "warn" },
};

/**
 * Confirms the e-mailed token exactly once per page load. The request is made from the browser (not while the page renders),
 * so link scanners that merely fetch the URL do not consume the token, and the ref guard blocks duplicate requests
 * (React strict-mode double effects, re-renders).
 */
export default function VerifyClient({ token }) {
  const started = useRef(false);
  const [outcome, setOutcome] = useState(token ? "pending" : "invalid");

  useEffect(() => {
    // Keep the secret out of the address bar, history and any later Referer header.
    if (window.location.search) window.history.replaceState(null, "", window.location.pathname);
    if (!token || started.current) return;
    started.current = true;
    fetch("/api/newsletter/verify", { method: "POST", headers: { "Content-Type": "application/json" }, cache: "no-store", body: JSON.stringify({ token }) })
      .then((response) => response.json().catch(() => ({})))
      .then((result) => setOutcome(result.ok ? "success" : COPY[result.kind] ? result.kind : "unavailable"))
      .catch(() => setOutcome("unavailable"));
  }, [token]);

  if (outcome === "pending") {
    return (
      <div className={styles.verify} role="status" aria-live="polite">
        <h1>Confirming your subscription…</h1>
        <p>This only takes a moment.</p>
      </div>
    );
  }
  const copy = COPY[outcome];
  return (
    <div className={styles.verify} data-tone={copy.tone} role="status" aria-live="polite">
      <h1>{copy.title}</h1>
      <p>{copy.body}</p>
      <p className={styles.verifyActions}>
        <a className="btn btn-coral btn-sm" href="/blog">Read our blog</a>
        <a className="btn btn-line btn-sm" href="/">Back to home</a>
      </p>
    </div>
  );
}
