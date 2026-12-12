import { REQUEST_TIMEOUT_MS, normalizeItem, normalizeSlug, resolveBlogApiConfig } from "./blogApi.mjs";

export const SITEMAP_PAGE_LIMIT = 100; // the backend's maximum page size
export const SITEMAP_MAX_PAGES = 20; // hard bound: at most 2,000 articles / 20 requests per sitemap build
export const SITEMAP_REVALIDATE_SECONDS = 3600;

// W3C Datetime (ISO 8601 profile): a date, or a date-time that carries an explicit UTC offset.
const W3C_DATETIME = /^\d{4}-\d{2}-\d{2}(?:T\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?(?:Z|[+-]\d{2}:\d{2}))?$/;
const FUTURE_TOLERANCE_MS = 5 * 60 * 1000;

/** Newest valid timestamp among the candidates, as a Date; undefined (=> lastmod omitted) when none is valid. */
export function resolveLastModified(...args) {
  const now = args.pop();
  let best;
  for (const raw of args) {
    if (typeof raw !== "string" || !W3C_DATETIME.test(raw)) continue;
    const time = Date.parse(raw);
    if (Number.isNaN(time) || time > now + FUTURE_TOLERANCE_MS || new Date(time).getUTCFullYear() < 2000) continue;
    if (best === undefined || time > best) best = time;
  }
  return best === undefined ? undefined : new Date(best);
}

/**
 * Collects every published article of the configured RIO client for the sitemap.
 *
 * Returns { ok: true, complete, entries } where entries = [{ slug, lastModified: Date|undefined }], or
 * { ok: false, kind } when nothing could be read. `ok: true` with zero entries means the API *confirmed* there are no
 * published articles; any request/parse failure is reported as ok:false (or complete:false after a partial read), never
 * as an empty list.
 */
export async function fetchPublishedArticleEntries(options = {}) {
  const fetchImpl = options.fetchImpl ?? globalThis.fetch;
  const maxPages = options.maxPages ?? SITEMAP_MAX_PAGES;
  let config;
  try {
    config = resolveBlogApiConfig(options.env ?? process.env);
  } catch (error) {
    return { ok: false, kind: "config", message: error.message };
  }

  const bySlug = new Map();
  let page = 1;
  let complete = false;
  let failure = null;

  while (page <= maxPages) {
    const query = new URLSearchParams({ page: String(page), limit: String(SITEMAP_PAGE_LIMIT), view: "summary", sort_by: "published_at", sort_order: "desc" });
    let payload;
    try {
      const response = await fetchImpl(`${config.baseUrl}/blogs?${query}`, {
        headers: { Accept: "application/json" },
        signal: AbortSignal.timeout(options.timeoutMs ?? REQUEST_TIMEOUT_MS),
        next: { revalidate: options.revalidate ?? SITEMAP_REVALIDATE_SECONDS, tags: [`blogs:${config.clientPublicId}`] },
      });
      if (!response.ok) throw new Error(`status ${response.status}`);
      payload = await response.json();
    } catch (error) {
      failure = { kind: error?.name === "TimeoutError" || error?.name === "AbortError" ? "timeout" : "network", message: String(error?.message ?? error) };
      break;
    }
    const data = payload?.success === false ? null : payload?.data;
    if (!data || !Array.isArray(data.items)) {
      failure = { kind: "invalid", message: "unexpected response shape" };
      break;
    }
    for (const raw of data.items) {
      const item = normalizeItem(raw); // drops drafts/unpublished and malformed items
      const slug = item ? normalizeSlug(item.slug) : null;
      if (!slug || bySlug.has(slug)) continue; // invalid slug or duplicate URL
      const lastModified = resolveLastModified(item.updatedAt, item.publishedAt, options.now ?? Date.now());
      bySlug.set(slug, { slug, ...(lastModified ? { lastModified } : {}) });
    }
    const pagination = data.pagination ?? {};
    if (!pagination.has_next_page || data.items.length === 0 || (Number.isInteger(pagination.total_pages) && page >= pagination.total_pages)) {
      complete = true;
      break;
    }
    page += 1;
  }

  // Safety cap reached with more pages still reported: never publish a silently truncated sitemap.
  if (!complete && !failure) failure = { kind: "limit", message: `more than ${maxPages * SITEMAP_PAGE_LIMIT} articles; raise SITEMAP_MAX_PAGES` };

  if (failure && bySlug.size === 0) return { ok: false, ...failure };
  return { ok: true, complete: complete && !failure, entries: [...bySlug.values()], ...(failure ? { failure } : {}) };
}
