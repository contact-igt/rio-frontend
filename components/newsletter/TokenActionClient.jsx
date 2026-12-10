"use client";

import { useEffect, useRef, useState } from "react";
import styles from "./newsletter.module.css";

const ACTIONS = {
  unsubscribe: {
    endpoint: "/api/newsletter/unsubscribe",
    prompt: { title: "Unsubscribe from our newsletter?", body: "You'll stop receiving blog updates from Rio Children's Hospital. You can subscribe again at any time.", button: "Yes, unsubscribe me", busy: "Unsubscribing…" },
    success: { title: "You've been unsubscribed", body: "You will no longer receive our newsletter. If this was a mistake, you can subscribe again from our blog.", tone: "ok" },
    invalid: { title: "This link can't be used", body: "The unsubscribe link looks incomplete or invalid. Please use the link in the most recent email we sent you.", tone: "warn" },
  },
  resubscribe: {
    endpoint: "/api/newsletter/resubscribe",
    prompt: { title: "Subscribe to our newsletter again?", body: "By confirming, you agree to receive blog updates from Rio Children's Hospital by email. You can unsubscribe at any time using the link in every email.", button: "Yes, subscribe me again", busy: "Confirming…" },
    success: { title: "Welcome back!", body: "Your subscription is active again and you'll receive our blog updates.", tone: "ok" },
    invalid: { title: "This link can't be used", body: "It may be invalid, expired, or already used. If you've already confirmed, you're all set. Otherwise, please subscribe again from our blog to get a new link.", tone: "warn" },
  },
};
const SHARED = {
  rate_limited: { title: "Too many attempts", body: "Please wait a few minutes and try again.", tone: "warn", retry: true },
  unavailable: { title: "We couldn't complete this right now", body: "The service is temporarily unavailable. Please try again in a little while.", tone: "warn", retry: true },
};

/**
 * Explicit confirmation for unsubscribe / resubscribe. Opening the page (a GET, or an e-mail link scanner) only renders the
 * prompt; the token is spent only when the visitor presses the button. The token is held in memory and removed from the
 * address bar. A ref lock prevents duplicate requests (double click, re-render); after a failure that is safe to repeat
 * (outage, rate limit) the lock is released so the visitor can retry.
 */
export default function TokenActionClient({ mode, token }) {
  const config = ACTIONS[mode];
  const busy = useRef(false);
  const [state, setState] = useState(token ? "ready" : "invalid");

  useEffect(() => {
    if (window.location.search) window.history.replaceState(null, "", window.location.pathname);
  }, []);

  async function confirm() {
    if (busy.current || !token) return;
    busy.current = true;
    setState("pending");
    try {
      const response = await fetch(config.endpoint, { method: "POST", headers: { "Content-Type": "application/json" }, cache: "no-store", referrerPolicy: "no-referrer", body: JSON.stringify({ token }) });
      const result = await response.json().catch(() => ({}));
      if (result.ok) return setState("success");
      const kind = result.kind === "invalid" ? "invalid" : result.kind === "rate_limited" ? "rate_limited" : "unavailable";
      if (kind === "invalid") return setState("invalid");
      busy.current = false;
      setState(kind);
    } catch {
      busy.current = false;
      setState("unavailable");
    }
  }

  const resolved = state === "success" ? config.success : state === "invalid" ? config.invalid : SHARED[state];
  if (resolved) {
    return (
      <div className={styles.verify} data-tone={resolved.tone} role="status" aria-live="polite">
        <h1>{resolved.title}</h1>
        <p>{resolved.body}</p>
        <p className={styles.verifyActions}>
          {resolved.retry && <button type="button" className="btn btn-coral btn-sm" onClick={confirm}>Try again</button>}
          <a className="btn btn-line btn-sm" href="/blog">Read our blog</a>
          <a className="btn btn-line btn-sm" href="/">Back to home</a>
        </p>
      </div>
    );
  }
  const pending = state === "pending";
  return (
    <div className={styles.verify} role="region" aria-live="polite" aria-busy={pending}>
      <h1>{config.prompt.title}</h1>
      <p>{config.prompt.body}</p>
      <p className={styles.verifyActions}>
        <button type="button" className="btn btn-coral btn-sm" onClick={confirm} disabled={pending}>{pending ? config.prompt.busy : config.prompt.button}</button>
        <a className="btn btn-line btn-sm" href="/blog">No, take me back</a>
      </p>
    </div>
  );
}
