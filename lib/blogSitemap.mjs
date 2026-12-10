import { REQUEST_TIMEOUT_MS, normalizeItem, normalizeSlug, resolveBlogApiConfig } from "./blogApi.mjs";

export const SITEMAP_PAGE_LIMIT = 100; // the backend's maximum page size
export const SITEMAP_MAX_PAGES = 20; // hard bound: at most 2,000 articles / 20 requests per sitemap build
export const SITEMAP_REVALIDATE_SECONDS = 3600;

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
      const modified = Date.parse(item.updatedAt ?? item.publishedAt ?? "");
      bySlug.set(slug, { slug, lastModified: Number.isNaN(modified) ? undefined : new Date(modified) });
    }
    const pagination = data.pagination ?? {};
    if (!pagination.has_next_page || data.items.length === 0 || (Number.isInteger(pagination.total_pages) && page >= pagination.total_pages)) {
      complete = true;
      break;
    }
    page += 1;
  }

  if (failure && bySlug.size === 0) return { ok: false, ...failure };
  return { ok: true, complete: complete && !failure, entries: [...bySlug.values()], ...(failure ? { failure } : {}) };
}

/**
 * Site pages first (always), then articles. An unreadable article list ({ ok: false }) leaves the site pages intact and
 * simply omits articles from this response; it is never interpreted as "no articles".
 */
export function composeSitemap({ siteUrl, paths, articles }) {
  const entries = paths.map((path) => ({ url: `${siteUrl}${path}` }));
  if (!articles.ok) return { entries, warning: `blog articles omitted (${articles.kind}): ${articles.message ?? ""}` };
  for (const { slug, lastModified } of articles.entries) {
    entries.push({ url: `${siteUrl}/blog/${slug}`, ...(lastModified ? { lastModified } : {}) });
  }
  return { entries, warning: articles.complete ? null : "blog article list is partial" };
}
