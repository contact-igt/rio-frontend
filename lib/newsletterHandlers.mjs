/**
 * Request handlers behind app/api/newsletter/*. Written against the standard Request/Response so they can be tested
 * without Next.js. Responses are never cacheable and never include subscriber details.
 */
import { confirmNewsletterResubscription, isValidToken, isValidUnsubscribeToken, subscribeToNewsletter, unsubscribeFromNewsletter, verifyNewsletterToken } from "./newsletterApi.mjs";

const MAX_BODY_BYTES = 2048;
const HEADERS = { "Cache-Control": "no-store, max-age=0", "Content-Type": "application/json; charset=utf-8", "X-Robots-Tag": "noindex, nofollow", "Referrer-Policy": "no-referrer" };

export const json = (body, status = 200, extra = {}) => new Response(JSON.stringify(body), { status, headers: { ...HEADERS, ...extra } });

/** Best-effort fixed-window limiter (per server instance). The backend's own public-write limiter stays authoritative. */
export function createRateLimiter({ limit, windowMs, now = () => Date.now() }) {
  const hits = new Map();
  return (key) => {
    const time = now();
    const entry = hits.get(key);
    if (!entry || entry.resetAt <= time) {
      if (hits.size > 5000) for (const [k, v] of hits) if (v.resetAt <= time) hits.delete(k);
      hits.set(key, { count: 1, resetAt: time + windowMs });
      return true;
    }
    entry.count += 1;
    return entry.count <= limit;
  };
}

function visitorKey(request) {
  const forwarded = request.headers.get("x-forwarded-for") ?? request.headers.get("x-real-ip") ?? "";
  return forwarded.split(",")[0].trim().slice(0, 64) || "unknown";
}

/** State-changing requests must come from this site (browsers always send Origin on cross-origin POSTs). */
export function isSameOrigin(request) {
  const origin = request.headers.get("origin");
  if (!origin) return true; // non-browser callers (and same-origin GET-less fetches in some clients)
  try {
    const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

async function readJson(request) {
  const length = Number(request.headers.get("content-length") ?? 0);
  if (length > MAX_BODY_BYTES) return null;
  try {
    const text = await request.text();
    if (text.length > MAX_BODY_BYTES) return null;
    const value = JSON.parse(text);
    return value && typeof value === "object" && !Array.isArray(value) ? value : null;
  } catch {
    return null;
  }
}

const subscribeLimiter = createRateLimiter({ limit: 5, windowMs: 10 * 60_000 });
const verifyLimiter = createRateLimiter({ limit: 20, windowMs: 10 * 60_000 });

export function createSubscribeHandler({ subscribe = subscribeToNewsletter, limiter = subscribeLimiter, options = {} } = {}) {
  return async function POST(request) {
    if (!isSameOrigin(request)) return json({ ok: false, kind: "forbidden" }, 403);
    const body = await readJson(request);
    if (!body) return json({ ok: false, kind: "invalid_request" }, 400);
    // Honeypot: real visitors never see or fill this field. Pretend success so bots learn nothing.
    if (typeof body.company === "string" && body.company.trim()) return json({ ok: true });
    if (!limiter(visitorKey(request))) return json({ ok: false, kind: "rate_limited" }, 429, { "Retry-After": "600" });
    // Only these three fields are read; anything else (including a client id) is ignored.
    const result = await subscribe({ email: body.email, consent: body.consent, source: body.source }, options);
    if (result.ok) return json({ ok: true });
    const status = { invalid_email: 422, consent_required: 422, rate_limited: 429, unavailable: 503 }[result.kind] ?? 503;
    return json({ ok: false, kind: result.kind }, status);
  };
}

export function createVerifyHandler({ verify = verifyNewsletterToken, limiter = verifyLimiter, options = {} } = {}) {
  return async function POST(request) {
    if (!isSameOrigin(request)) return json({ ok: false, kind: "forbidden" }, 403);
    const body = await readJson(request);
    if (!body || !isValidToken(body.token)) return json({ ok: false, kind: "invalid" }, 200);
    if (!limiter(visitorKey(request))) return json({ ok: false, kind: "rate_limited" }, 429, { "Retry-After": "600" });
    const result = await verify(body.token, options);
    if (result.ok) return json({ ok: true });
    return json({ ok: false, kind: result.kind }, result.kind === "unavailable" ? 503 : result.kind === "rate_limited" ? 429 : 200);
  };
}

const unsubscribeLimiter = createRateLimiter({ limit: 20, windowMs: 10 * 60_000 });
const resubscribeLimiter = createRateLimiter({ limit: 10, windowMs: 10 * 60_000 });

/** Shared POST handler for the token-confirm actions. Only { token } is read from the body; the tenant is never chosen by the visitor. */
function createTokenActionHandler({ action, validate, limiter, options }) {
  return async function POST(request) {
    if (!isSameOrigin(request)) return json({ ok: false, kind: "forbidden" }, 403);
    const body = await readJson(request);
    if (!body || !validate(body.token)) return json({ ok: false, kind: "invalid" }, 200);
    if (!limiter(visitorKey(request))) return json({ ok: false, kind: "rate_limited" }, 429, { "Retry-After": "600" });
    const result = await action(body.token, options);
    if (result.ok) return json({ ok: true });
    return json({ ok: false, kind: result.kind }, result.kind === "unavailable" ? 503 : result.kind === "rate_limited" ? 429 : 200);
  };
}

export function createUnsubscribeHandler({ unsubscribe = unsubscribeFromNewsletter, limiter = unsubscribeLimiter, options = {} } = {}) {
  return createTokenActionHandler({ action: unsubscribe, validate: isValidUnsubscribeToken, limiter, options });
}

export function createResubscribeHandler({ resubscribe = confirmNewsletterResubscription, limiter = resubscribeLimiter, options = {} } = {}) {
  return createTokenActionHandler({ action: resubscribe, validate: isValidToken, limiter, options });
}
