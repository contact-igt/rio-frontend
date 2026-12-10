/**
 * Server-side client for the CRM's public blog feedback endpoints:
 *   POST {BLOG_API_BASE_URL}/blogs/{slug}/feedback          body { response: "yes" | "no" }
 *   GET  {BLOG_API_BASE_URL}/blogs/{slug}/feedback-summary
 *
 * Visitor identity: the CRM identifies a voter by the HttpOnly `feedback_visitor_id` cookie (a 64-hex random secret it hashes
 * with a server secret). Because the browser talks to this site, not to the CRM, the proxy handler must carry that cookie
 * for exactly one visitor: it forwards only the cookie of the current request and relays only the id the CRM returned for
 * that same request. Nothing is stored server-side, so visitors can never share an identity.
 *
 * The tenant is fixed by BLOG_API_BASE_URL. The slug is validated, client ids from the browser are never read, and the
 * visitor's IP is not forwarded (the CRM cannot trust it, and spoofed forwarding headers would let a visitor dodge limits).
 */
import { REQUEST_TIMEOUT_MS, normalizeSlug, resolveBlogApiConfig } from "./blogApi.mjs";

export const FEEDBACK_COOKIE = "feedback_visitor_id";
export const FEEDBACK_RESPONSES = Object.freeze(["yes", "no"]);
const VISITOR_ID_PATTERN = /^[0-9a-f]{64}$/;

export const isValidVisitorId = (value) => typeof value === "string" && VISITOR_ID_PATTERN.test(value);

/** Reads one cookie from a Cookie request header. Returns undefined when absent or not a valid visitor id. */
export function readVisitorId(cookieHeader) {
  if (typeof cookieHeader !== "string" || cookieHeader.length > 4096) return undefined;
  for (const part of cookieHeader.split(";")) {
    const index = part.indexOf("=");
    if (index < 0 || part.slice(0, index).trim() !== FEEDBACK_COOKIE) continue;
    const value = part.slice(index + 1).trim();
    return isValidVisitorId(value) ? value : undefined; // the first occurrence wins; malformed values are ignored
  }
  return undefined;
}

/** Extracts the visitor id from the CRM's Set-Cookie response header(s). */
export function readSetCookieVisitorId(headers) {
  let lines = [];
  if (typeof headers?.getSetCookie === "function") lines = headers.getSetCookie();
  else if (headers?.get?.("set-cookie")) lines = String(headers.get("set-cookie")).split(/,(?=\s*[A-Za-z0-9_-]+=)/);
  for (const line of lines) {
    const [pair] = String(line).split(";");
    const index = pair.indexOf("=");
    if (index > 0 && pair.slice(0, index).trim() === FEEDBACK_COOKIE) {
      const value = pair.slice(index + 1).trim();
      if (isValidVisitorId(value)) return value;
    }
  }
  return undefined;
}

function failureKind(status) {
  if (status === 404) return "not_found"; // missing, unpublished or another tenant's article: the CRM scopes every lookup to the tenant
  if (status === 403) return "disabled";
  if (status === 422 || status === 400) return "invalid";
  if (status === 429) return "rate_limited";
  return "unavailable";
}

async function call(url, init, options) {
  try {
    return await (options.fetchImpl ?? globalThis.fetch)(url, { ...init, cache: "no-store", signal: AbortSignal.timeout(options.timeoutMs ?? REQUEST_TIMEOUT_MS) });
  } catch {
    return null;
  }
}

/**
 * Records a vote for the visitor identified by `visitorId` (or a new visitor when undefined).
 * Resolves to { ok: true, response, visitorId? } or { ok: false, kind }.
 */
export async function submitBlogFeedback({ slug, response, visitorId, userAgent } = {}, options = {}) {
  const cleanSlug = normalizeSlug(slug);
  if (!cleanSlug) return { ok: false, kind: "not_found" };
  if (!FEEDBACK_RESPONSES.includes(response)) return { ok: false, kind: "invalid" };
  let config;
  try { config = resolveBlogApiConfig(options.env ?? process.env); } catch { return { ok: false, kind: "unavailable" }; }
  const headers = { Accept: "application/json", "Content-Type": "application/json" };
  if (isValidVisitorId(visitorId)) headers.Cookie = `${FEEDBACK_COOKIE}=${visitorId}`;
  if (typeof userAgent === "string" && userAgent) headers["User-Agent"] = userAgent.slice(0, 300);
  const reply = await call(`${config.baseUrl}/blogs/${encodeURIComponent(cleanSlug)}/feedback`, { method: "POST", headers, body: JSON.stringify({ response }) }, options);
  if (!reply) return { ok: false, kind: "unavailable" };
  if (!reply.ok) return { ok: false, kind: failureKind(reply.status) };
  let payload = null;
  try { payload = await reply.json(); } catch { /* success without a body is still success */ }
  if (payload && payload.success === false) return { ok: false, kind: "unavailable" };
  // The id the CRM answered with belongs to this request only; a cookie we already forwarded stays the identity.
  const issued = readSetCookieVisitorId(reply.headers) ?? (isValidVisitorId(visitorId) ? visitorId : undefined);
  return { ok: true, response, visitorId: issued };
}

const count = (value) => (Number.isFinite(Number(value)) && Number(value) >= 0 ? Math.floor(Number(value)) : 0);

/** { yes_count, no_count, total_count, helpful_percentage } -> camelCase with sane numbers. */
export function normalizeSummary(raw) {
  const data = raw && typeof raw === "object" ? raw : {};
  const yes = count(data.yes_count);
  const no = count(data.no_count);
  const total = yes + no;
  return { yes, no, total, helpfulPercentage: total > 0 ? Math.round((yes / total) * 100) : 0 };
}

export async function fetchFeedbackSummary(slug, options = {}) {
  const cleanSlug = normalizeSlug(slug);
  if (!cleanSlug) return { ok: false, kind: "not_found" };
  let config;
  try { config = resolveBlogApiConfig(options.env ?? process.env); } catch { return { ok: false, kind: "unavailable" }; }
  const reply = await call(`${config.baseUrl}/blogs/${encodeURIComponent(cleanSlug)}/feedback-summary`, { method: "GET", headers: { Accept: "application/json" } }, options);
  if (!reply) return { ok: false, kind: "unavailable" };
  if (!reply.ok) return { ok: false, kind: failureKind(reply.status) };
  let payload = null;
  try { payload = await reply.json(); } catch { return { ok: false, kind: "unavailable" }; }
  if (!payload || payload.success === false) return { ok: false, kind: "unavailable" };
  return { ok: true, summary: normalizeSummary(payload.data) };
}
