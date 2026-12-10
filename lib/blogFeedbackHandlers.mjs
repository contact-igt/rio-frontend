/**
 * Handlers behind app/api/blog/[slug]/feedback and .../feedback-summary. Standard Request/Response so they are testable
 * without Next.js. Every response is private + uncacheable and varies on Cookie, so one visitor's reply can never be served
 * to another visitor.
 */
import { FEEDBACK_COOKIE, FEEDBACK_RESPONSES, fetchFeedbackSummary, readVisitorId, submitBlogFeedback } from "./blogFeedback.mjs";
import { createRateLimiter, isSameOrigin } from "./newsletterHandlers.mjs";
import { normalizeSlug } from "./blogApi.mjs";

const MAX_BODY_BYTES = 512;
const HEADERS = { "Cache-Control": "private, no-store, max-age=0", Vary: "Cookie", "Content-Type": "application/json; charset=utf-8", "X-Robots-Tag": "noindex, nofollow", "Referrer-Policy": "no-referrer" };
const STATUS = { not_found: 404, disabled: 403, invalid: 422, rate_limited: 429, unavailable: 503 };
const ONE_YEAR_SECONDS = 365 * 24 * 60 * 60;

const reply = (body, status = 200, extra = {}) => new Response(JSON.stringify(body), { status, headers: { ...HEADERS, ...extra } });

function visitorCookie(request, visitorId) {
  const secure = new URL(request.url).protocol === "https:" || request.headers.get("x-forwarded-proto") === "https";
  return `${FEEDBACK_COOKIE}=${visitorId}; Path=/; Max-Age=${ONE_YEAR_SECONDS}; HttpOnly; SameSite=Lax${secure ? "; Secure" : ""}`;
}

async function readBody(request) {
  if (Number(request.headers.get("content-length") ?? 0) > MAX_BODY_BYTES) return null;
  try {
    const text = await request.text();
    if (text.length > MAX_BODY_BYTES) return null;
    const value = JSON.parse(text);
    return value && typeof value === "object" && !Array.isArray(value) ? value : null;
  } catch {
    return null;
  }
}

// Best-effort, per server instance. Buckets are the visitor's own cookie id, or one shared bucket for cookie-less callers:
// forwarded-IP headers are client-controlled unless a trusted proxy rewrites them, so they are not used for limiting. The
// CRM's public-write limiter stays authoritative.
const submitLimiter = createRateLimiter({ limit: 20, windowMs: 10 * 60_000 });
const anonymousLimiter = createRateLimiter({ limit: 60, windowMs: 10 * 60_000 });
const summaryLimiter = createRateLimiter({ limit: 120, windowMs: 60_000 });

export function createFeedbackHandler({ submit = submitBlogFeedback, limiter = submitLimiter, anonLimiter = anonymousLimiter, options = {} } = {}) {
  return async function POST(request, context = {}) {
    if (!isSameOrigin(request)) return reply({ ok: false, kind: "forbidden" }, 403);
    const slug = normalizeSlug((await context.params)?.slug);
    if (!slug) return reply({ ok: false, kind: "not_found" }, 404);
    const body = await readBody(request);
    // Only `response` is read. A client id, visitor id or slug in the body is ignored.
    if (!body || !FEEDBACK_RESPONSES.includes(body.response)) return reply({ ok: false, kind: "invalid" }, 422);
    const visitorId = readVisitorId(request.headers.get("cookie") ?? "");
    const allowed = visitorId ? limiter(visitorId) : anonLimiter("anonymous");
    if (!allowed) return reply({ ok: false, kind: "rate_limited" }, 429, { "Retry-After": "600" });
    const result = await submit({ slug, response: body.response, visitorId, userAgent: request.headers.get("user-agent") ?? undefined }, options);
    if (!result.ok) return reply({ ok: false, kind: result.kind }, STATUS[result.kind] ?? 503);
    return reply({ ok: true, response: result.response }, 200, result.visitorId ? { "Set-Cookie": visitorCookie(request, result.visitorId) } : {});
  };
}

export function createFeedbackSummaryHandler({ summarize = fetchFeedbackSummary, limiter = summaryLimiter, options = {} } = {}) {
  return async function GET(request, context = {}) {
    const slug = normalizeSlug((await context.params)?.slug);
    if (!slug) return reply({ ok: false, kind: "not_found" }, 404);
    if (!limiter("summary")) return reply({ ok: false, kind: "rate_limited" }, 429, { "Retry-After": "60" });
    const result = await summarize(slug, options);
    if (!result.ok) return reply({ ok: false, kind: result.kind }, STATUS[result.kind] ?? 503);
    return reply({ ok: true, summary: result.summary });
  };
}
