"use client";

import { useId, useRef, useState } from "react";
import { CONSENT_TEXT, MESSAGES, isValidEmail } from "@/lib/newsletterValidation.mjs";
import styles from "./newsletter.module.css";

const DEFAULTS = {
  heading: "Subscribe to our newsletter",
  description: "Get new articles and health updates from Rio Children's Hospital in your inbox.",
  buttonLabel: "Subscribe",
  placeholder: "Your email address",
};

/**
 * Newsletter signup. Posts to this site's own /api/newsletter/subscribe, which talks to the CRM for the fixed RIO tenant.
 * The browser only ever sends: email, consent and which placement the form is in.
 */
export default function NewsletterForm({ source = "blog_listing", variant = "card", heading, description, buttonLabel, placeholder }) {
  const uid = useId();
  const lock = useRef(false);
  const [email, setEmail] = useState("");
  const [consent, setConsent] = useState(false);
  const [company, setCompany] = useState(""); // honeypot
  const [state, setState] = useState({ status: "idle", message: "" });
  const text = { heading: heading || DEFAULTS.heading, description: description ?? DEFAULTS.description, buttonLabel: buttonLabel || DEFAULTS.buttonLabel, placeholder: placeholder || DEFAULTS.placeholder };

  async function submit(event) {
    event.preventDefault();
    if (lock.current) return; // duplicate submission (double click / Enter twice) while a request is in flight
    if (!isValidEmail(email)) return setState({ status: "error", message: MESSAGES.invalid_email });
    if (!consent) return setState({ status: "error", message: MESSAGES.consent_required });
    lock.current = true;
    setState({ status: "submitting", message: "" });
    try {
      const response = await fetch("/api/newsletter/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        cache: "no-store",
        body: JSON.stringify({ email: email.trim(), consent: true, source, company }),
      });
      const result = await response.json().catch(() => ({}));
      if (response.ok && result.ok) {
        setEmail("");
        setConsent(false);
        setState({ status: "success", message: MESSAGES.success });
        return; // the lock stays set: the form is replaced by the confirmation
      }
      setState({ status: "error", message: MESSAGES[result.kind] ?? MESSAGES.unavailable });
    } catch {
      setState({ status: "error", message: MESSAGES.unavailable });
    }
    lock.current = false;
  }

  const busy = state.status === "submitting";
  return (
    <section className={styles.box} data-variant={variant} aria-labelledby={`${uid}-h`}>
      <h2 id={`${uid}-h`} className={styles.heading}>{text.heading}</h2>
      {text.description ? <p className={styles.description}>{text.description}</p> : null}
      {state.status === "success" ? (
        <p role="status" className={styles.success}>{state.message}</p>
      ) : (
        <form onSubmit={submit} noValidate className={styles.form}>
          <label htmlFor={`${uid}-email`} className={styles.srOnly}>Email address</label>
          <input id={`${uid}-email`} className={styles.input} type="email" name="email" autoComplete="email" inputMode="email" maxLength={254} placeholder={text.placeholder} value={email} onChange={(e) => setEmail(e.target.value)} disabled={busy} aria-invalid={state.status === "error" && !isValidEmail(email)} aria-describedby={`${uid}-msg`} required />
          <div className={styles.trap} aria-hidden="true">
            <label>Company<input type="text" name="company" tabIndex={-1} autoComplete="off" value={company} onChange={(e) => setCompany(e.target.value)} /></label>
          </div>
          <label className={styles.consent}>
            <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} disabled={busy} required />
            <span>{CONSENT_TEXT}</span>
          </label>
          <button type="submit" className="btn btn-coral" disabled={busy} aria-busy={busy}>{busy ? "Subscribing…" : text.buttonLabel}</button>
          <p id={`${uid}-msg`} role="alert" aria-live="polite" className={styles.error}>{state.status === "error" ? state.message : ""}</p>
        </form>
      )}
    </section>
  );
}
