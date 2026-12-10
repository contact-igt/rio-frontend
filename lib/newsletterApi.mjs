/**
 * Server-side newsletter client for the RIO site (POST {BLOG_API_BASE_URL}/newsletter/subscribe | /verify).
 *
 * The tenant is fixed by BLOG_API_BASE_URL. Browser input can only supply the email address, the consent flag and a
 * whitelisted placement name; every other field of the upstream request is built here. Requests are never cached, and
 * neither e-mail addresses nor tokens are logged or returned beyond what the visitor typed.
 */
import { REQUEST_TIMEOUT_MS, resolveBlogApiConfig } from "./blogApi.mjs";

import { CONSENT_TEXT, MAX_EMAIL_LENGTH, isValidEmail, isValidToken, isValidUnsubscribeToken } from "./newsletterValidation.mjs";

export { CONSENT_TEXT, MAX_EMAIL_LENGTH, isValidEmail, isValidToken, isValidUnsubscribeToken };
export const CONSENT_VERSION = "v1";
export const SOURCES = Object.freeze({ blog_listing: "blog_listing", blog_article: "blog_article", blog_sidebar: "blog_sidebar", blog_custom_block: "blog_custom_block" });

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Maps a backend answer to a small, non-revealing result. kind is one of validation | rate_limited | unavailable | invalid. */
function failureKind(status) {
  if (status === 422 || status === 400) return "validation";
  if (status === 429) return "rate_limited";
  if (status === 404) return "invalid";
  return "unavailable";
}

async function post(path, body, options) {
  let config;
  try {
    config = resolveBlogApiConfig(options.env ?? process.env);
  } catch {
    return { ok: false, kind: "unavailable" };
  }
  try {
    const response = await (options.fetchImpl ?? globalThis.fetch)(`${config.baseUrl}/newsletter/${path}`, {
      method: "POST",
      headers: { Accept: "application/json", "Content-Type": "application/json" },
      body: JSON.stringify(body),
      cache: "no-store",
      signal: AbortSignal.timeout(options.timeoutMs ?? REQUEST_TIMEOUT_MS),
    });
    if (!response.ok) return { ok: false, kind: failureKind(response.status), status: response.status };
    let payload = null;
    try { payload = await response.json(); } catch { /* an empty 2xx body still counts as success */ }
    if (payload && payload.success === false) return { ok: false, kind: "unavailable" };
    return { ok: true, clientPublicId: config.clientPublicId };
  } catch {
    return { ok: false, kind: "unavailable" };
  }
}

/**
 * Subscribes an address. The visitor always gets the same success outcome whether or not the address already exists
 * (the backend answers identically), so subscriber status is never revealed.
 */
export async function subscribeToNewsletter({ email, consent, source } = {}, options = {}) {
  if (!isValidEmail(email)) return { ok: false, kind: "invalid_email" };
  if (consent !== true) return { ok: false, kind: "consent_required" };
  const placement = Object.hasOwn(SOURCES, source) ? SOURCES[source] : SOURCES.blog_listing;
  const result = await post("subscribe", { email: email.trim(), consent: true, consent_version: CONSENT_VERSION, consent_text: CONSENT_TEXT, source: placement }, options);
  if (result.ok) return { ok: true };
  return { ok: false, kind: result.kind === "validation" ? "invalid_email" : result.kind === "invalid" ? "unavailable" : result.kind };
}

/**
 * Confirms an address from the e-mailed token. The backend reports an invalid, expired or already-used token with the same
 * 404, so those three cases cannot be told apart and share one outcome ("invalid").
 */
export async function verifyNewsletterToken(token, options = {}) {
  if (!isValidToken(token)) return { ok: false, kind: "invalid" };
  const result = await post("verify", { token }, options);
  if (result.ok) return { ok: true };
  return { ok: false, kind: result.kind === "validation" ? "invalid" : result.kind };
}

/**
 * Unsubscribes from the e-mailed signed token. The CRM is idempotent (repeating it still succeeds), so "already
 * unsubscribed" is indistinguishable from success and is reported as success. An unknown or tampered token (including one
 * minted for another tenant) is a 404 → "invalid". The token never expires, so there is no separate "expired" outcome.
 */
export async function unsubscribeFromNewsletter(token, options = {}) {
  if (!isValidUnsubscribeToken(token)) return { ok: false, kind: "invalid" };
  const result = await post("unsubscribe", { token }, options);
  if (result.ok) return { ok: true };
  return { ok: false, kind: result.kind === "validation" ? "invalid" : result.kind };
}

/**
 * Confirms a resubscription from the e-mailed single-use token. Invalid, expired and already-used tokens all come back as
 * the same 404 and share one outcome. The address the backend returns is deliberately dropped by post().
 */
export async function confirmNewsletterResubscription(token, options = {}) {
  if (!isValidToken(token)) return { ok: false, kind: "invalid" };
  const result = await post("resubscribe/confirm", { token }, options);
  if (result.ok) return { ok: true };
  return { ok: false, kind: result.kind === "validation" ? "invalid" : result.kind };
}

/**
 * Cross-tenant guard for verification links. The backend puts client_public_id in the link; it is never used to select a
 * tenant, only compared with the configured one. A link minted for another client is rejected without any request.
 */
export function linkMatchesConfiguredTenant(linkClientPublicId, env = process.env) {
  if (linkClientPublicId === undefined || linkClientPublicId === null || linkClientPublicId === "") return true; // older links carried no id
  if (typeof linkClientPublicId !== "string" || !UUID_PATTERN.test(linkClientPublicId)) return false;
  try {
    return resolveBlogApiConfig(env).clientPublicId === linkClientPublicId.toLowerCase();
  } catch {
    return false;
  }
}
