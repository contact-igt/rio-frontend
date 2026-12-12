/**
 * Public blog API service for the RIO website (Invictus Blog CRM, tenant: RIO Hospital).
 *
 * SERVER-SIDE ONLY. BLOG_API_BASE_URL is read from the server environment (it is not a NEXT_PUBLIC_ variable and is never
 * sent to the browser). The URL already contains this site's registered client public UUID:
 *   {backend}/api/v1/public/clients/{client_public_id}
 *
 * Tenant rules:
 *  - The client identity comes only from BLOG_API_BASE_URL. Browser query parameters can only influence page, search and
 *    sort; anything else (including client_public_id) is dropped.
 *  - There is no default client and no fallback content. A missing/invalid configuration or API failure is reported as an
 *    error result; it never returns another client's or hardcoded articles.
 *  - fetch() cache keys are the full request URL (which includes the client UUID) plus a tenant-specific tag, so cached
 *    data can never be shared with another client.
 */

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const PAGE_SIZE = 9;
export const MAX_SEARCH_LENGTH = 120;
export const REQUEST_TIMEOUT_MS = 8000;
export const REVALIDATE_SECONDS = 60;

/** Sort options exposed to visitors, mapped to the backend's supported sort_by / sort_order. */
export const SORT_OPTIONS = {
  newest: { label: "Newest first", sort_by: "published_at", sort_order: "desc" },
  oldest: { label: "Oldest first", sort_by: "published_at", sort_order: "asc" },
  title: { label: "Title A–Z", sort_by: "title", sort_order: "asc" },
};
export const DEFAULT_SORT = "newest";

export class BlogApiError extends Error {
  /** @param {"config"|"network"|"timeout"|"not_found"|"http"|"invalid"} kind */
  constructor(kind, message, status) {
    super(message);
    this.name = "BlogApiError";
    this.kind = kind;
    this.status = status;
  }
}

/** Validates BLOG_API_BASE_URL and extracts the tenant identity. Throws BlogApiError("config") when unusable. */
export function resolveBlogApiConfig(env = process.env) {
  const raw = typeof env.BLOG_API_BASE_URL === "string" ? env.BLOG_API_BASE_URL.trim() : "";
  if (!raw) throw new BlogApiError("config", "BLOG_API_BASE_URL is not configured");
  let url;
  try {
    url = new URL(raw);
  } catch {
    throw new BlogApiError("config", "BLOG_API_BASE_URL is not a valid URL");
  }
  if (!["http:", "https:"].includes(url.protocol) || url.username || url.password || url.search || url.hash) {
    throw new BlogApiError("config", "BLOG_API_BASE_URL must be a plain http(s) URL");
  }
  const path = url.pathname.replace(/\/+$/, "");
  const match = path.match(/^(.*\/api\/v1)\/public\/clients\/([^/]+)$/i);
  if (!match || !UUID_PATTERN.test(match[2])) {
    throw new BlogApiError("config", "BLOG_API_BASE_URL must end with /api/v1/public/clients/<client public UUID>");
  }
  return { baseUrl: `${url.origin}${path}`, clientPublicId: match[2].toLowerCase() };
}

const first = (value) => (Array.isArray(value) ? value[0] : value);

/** Whitelists visitor input. Only page, q and sort are honoured; everything else is ignored. */
export function parseListParams(searchParams = {}) {
  const pageNumber = Number.parseInt(String(first(searchParams.page) ?? "1"), 10);
  const page = Number.isFinite(pageNumber) && pageNumber >= 1 ? Math.min(pageNumber, 10_000) : 1;
  const q = String(first(searchParams.q) ?? "").replace(/\s+/g, " ").trim().slice(0, MAX_SEARCH_LENGTH);
  const requestedSort = String(first(searchParams.sort) ?? DEFAULT_SORT);
  const sort = Object.prototype.hasOwnProperty.call(SORT_OPTIONS, requestedSort) ? requestedSort : DEFAULT_SORT;
  return { page, q, sort };
}

export function buildListUrl(config, params, { limit = PAGE_SIZE } = {}) {
  const query = new URLSearchParams();
  query.set("page", String(params.page));
  query.set("limit", String(Math.max(1, Math.min(100, Number(limit) || PAGE_SIZE))));
  // Lightweight listing: cards only, no article bodies (the detail endpoint serves full content).
  query.set("view", "summary");
  if (params.q) query.set("search", params.q);
  const sort = SORT_OPTIONS[params.sort] ?? SORT_OPTIONS[DEFAULT_SORT];
  query.set("sort_by", sort.sort_by);
  query.set("sort_order", sort.sort_order);
  return `${config.baseUrl}/blogs?${query.toString()}`;
}

function safeHttpUrl(value) {
  if (typeof value !== "string" || !value) return null;
  try {
    const url = new URL(value);
    return ["http:", "https:"].includes(url.protocol) ? url.toString() : null;
  } catch {
    return null;
  }
}

/** Picks an image: the first usable R2 variant in `order` (default listing-sized "card"), then the original. Null when none is usable. */
export function pickImage(media, order = ["card", "content", "hero"]) {
  if (!media || typeof media !== "object") return null;
  const variants = media.variants && typeof media.variants === "object" ? media.variants : {};
  for (const name of order) {
    const url = safeHttpUrl(variants[name]?.url);
    if (url) return { url, width: variants[name]?.width ?? null, height: variants[name]?.height ?? null, alt: media.alt_text ?? "" };
  }
  const original = safeHttpUrl(media.original_url);
  return original ? { url: original, width: null, height: null, alt: media.alt_text ?? "" } : null;
}

/**
 * Reduces one API item to what the listing needs. The full article body (published_version.content_*, blocks_json) is
 * deliberately NOT passed on, so it never reaches the browser or the rendered HTML.
 */
export function normalizeItem(item) {
  if (!item || typeof item !== "object") return null;
  if (item.status !== undefined && item.status !== "published") return null; // never show drafts, even if one slipped through
  const slug = typeof item.slug === "string" ? item.slug.trim() : "";
  const title = typeof item.title === "string" ? item.title.trim() : "";
  if (!slug || !title || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/i.test(slug)) return null;
  const publishedAt = typeof item.published_at === "string" && !Number.isNaN(Date.parse(item.published_at)) ? item.published_at : null;
  return {
    id: String(item.id ?? slug),
    slug,
    title,
    excerpt: typeof item.excerpt === "string" && item.excerpt.trim() ? item.excerpt.trim() : null,
    author: typeof item.author?.name === "string" && item.author.name.trim() ? item.author.name.trim() : null,
    publishedAt,
    updatedAt: typeof item.updated_at === "string" && !Number.isNaN(Date.parse(item.updated_at)) ? item.updated_at : null,
    image: pickImage(item.featured_media),
  };
}

function normalizePagination(raw, itemCount, params, limit = PAGE_SIZE) {
  const totalItems = Number.isInteger(raw?.total_items) ? raw.total_items : itemCount;
  const totalPages = Number.isInteger(raw?.total_pages) ? raw.total_pages : Math.ceil(totalItems / limit);
  const page = Number.isInteger(raw?.page) ? raw.page : params.page;
  return { page, totalItems, totalPages, hasNext: Boolean(raw?.has_next_page), hasPrevious: Boolean(raw?.has_previous_page) };
}

/** Handles the real envelope: { success, message, data: { items: [...], pagination: {...} } }. */
export function normalizeListResponse(payload, params, limit = PAGE_SIZE) {
  const data = payload && typeof payload === "object" ? payload.data : null;
  if (!payload || payload.success === false || !data || !Array.isArray(data.items)) {
    throw new BlogApiError("invalid", "The blog service returned an unexpected response");
  }
  const items = data.items.map(normalizeItem).filter(Boolean);
  return { items, pagination: normalizePagination(data.pagination, items.length, params, limit) };
}

/**
 * Fetches published blogs for the configured client. Never throws: returns { ok: true, items, pagination, params } or
 * { ok: false, kind, message, params }.
 */
export async function fetchBlogList(rawParams = {}, options = {}) {
  const params = parseListParams(rawParams);
  const limit = Math.max(1, Math.min(100, Number(options.limit) || PAGE_SIZE));
  const fetchImpl = options.fetchImpl ?? globalThis.fetch;
  let config;
  try {
    config = resolveBlogApiConfig(options.env ?? process.env);
  } catch (error) {
    return { ok: false, kind: error.kind ?? "config", message: error.message, params };
  }
  const url = buildListUrl(config, params, { limit });
  try {
    const response = await fetchImpl(url, {
      headers: { Accept: "application/json" },
      signal: AbortSignal.timeout(options.timeoutMs ?? REQUEST_TIMEOUT_MS),
      // Tenant-specific by construction: the URL carries the client UUID, and the tag is namespaced by it.
      next: { revalidate: options.revalidate ?? REVALIDATE_SECONDS, tags: [`blogs:${config.clientPublicId}`] },
    });
    if (response.status === 404) throw new BlogApiError("not_found", "This blog is not available", 404);
    if (!response.ok) throw new BlogApiError("http", `The blog service responded with ${response.status}`, response.status);
    let payload;
    try {
      payload = await response.json();
    } catch {
      throw new BlogApiError("invalid", "The blog service returned an unreadable response");
    }
    const { items, pagination } = normalizeListResponse(payload, params, limit);
    return { ok: true, items, pagination, params };
  } catch (error) {
    if (error instanceof BlogApiError) return { ok: false, kind: error.kind, message: error.message, params };
    const timedOut = error?.name === "TimeoutError" || error?.name === "AbortError";
    return { ok: false, kind: timedOut ? "timeout" : "network", message: timedOut ? "The blog service took too long to respond" : "The blog service could not be reached", params };
  }
}

/** Builds a /blog link that keeps only the whitelisted listing state. */
export function listingHref({ page = 1, q = "", sort = DEFAULT_SORT } = {}) {
  const query = new URLSearchParams();
  if (page > 1) query.set("page", String(page));
  if (q) query.set("q", q);
  if (sort !== DEFAULT_SORT) query.set("sort", sort);
  const text = query.toString();
  return text ? `/blog?${text}` : "/blog";
}

/* ------------------------------------------------------------------------------------------------------------------
 * Single published article: GET {BLOG_API_BASE_URL}/blogs/{slug}
 * ---------------------------------------------------------------------------------------------------------------- */

const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const text = (value) => (typeof value === "string" && value.trim() ? value.trim() : null);

/** Visitor-supplied slugs are lowercased (the API does the same) and must be plain kebab-case before any request is made. */
export function normalizeSlug(value) {
  const slug = typeof value === "string" ? value.trim().toLowerCase() : "";
  return slug.length <= 191 && SLUG_PATTERN.test(slug) ? slug : null;
}

export function buildDetailUrl(config, slug) {
  return `${config.baseUrl}/blogs/${encodeURIComponent(slug)}`;
}

/**
 * Reduces the public detail payload to what the article renderers need. Returns null for anything that is not a published
 * article with a published version (drafts never render, even if the API were to return one).
 */
export function normalizeDetail(raw, requestedSlug) {
  if (!raw || typeof raw !== "object") return null;
  if (raw.status !== undefined && raw.status !== "published") return null;
  const slug = normalizeSlug(raw.slug);
  const version = raw.published_version;
  if (!slug || (requestedSlug && slug !== requestedSlug) || !version || typeof version !== "object") return null;
  const title = text(version.title) ?? text(raw.title);
  if (!title) return null;
  const templateKey = text(version.template_key) ?? "template_1";
  const publishedFeaturedId = version.featured_media_id == null ? null : String(version.featured_media_id);
  const topLevelFeaturedId = raw.featured_media?.id == null ? null : String(raw.featured_media.id);
  const featuredMediaMatchesPublished = publishedFeaturedId === null || topLevelFeaturedId === publishedFeaturedId;
  return {
    id: String(raw.id ?? slug),
    slug,
    title,
    excerpt: text(version.excerpt) ?? text(raw.excerpt),
    author: text(raw.author?.name),
    publishedAt: typeof raw.published_at === "string" && !Number.isNaN(Date.parse(raw.published_at)) ? raw.published_at : null,
    updatedAt: typeof raw.updated_at === "string" && !Number.isNaN(Date.parse(raw.updated_at)) ? raw.updated_at : null,
    // Public detail exposes Blog.featured_media while the published version carries its own media ID.
    // If those snapshots disagree, hide the image rather than showing a possibly unpublished replacement.
    image: featuredMediaMatchesPublished ? pickImage(raw.featured_media, ["hero", "content", "card"]) : null,
    contentHtml: typeof version.content_html === "string" ? version.content_html : "",
    blocks: version.blocks_json && typeof version.blocks_json === "object" ? version.blocks_json : null,
    template: {
      key: templateKey,
      version: Number.isInteger(version.template_version) ? version.template_version : 1,
      config: templateKey === "custom_template" && !version.template_invalid ? version.template_config_json ?? null : null,
      invalid: Boolean(version.template_invalid),
    },
    seo: { title: text(version.seo_title), description: text(version.seo_description) },
  };
}

/**
 * Fetches one published article for the configured client. Never throws: { ok: true, article } or
 * { ok: false, kind } where kind "not_found" must be turned into a 404 by the caller.
 */
export async function fetchBlogDetail(rawSlug, options = {}) {
  const slug = normalizeSlug(rawSlug);
  if (!slug) return { ok: false, kind: "not_found", message: "This article is not available" };
  const fetchImpl = options.fetchImpl ?? globalThis.fetch;
  let config;
  try {
    config = resolveBlogApiConfig(options.env ?? process.env);
  } catch (error) {
    return { ok: false, kind: error.kind ?? "config", message: error.message };
  }
  try {
    const response = await fetchImpl(buildDetailUrl(config, slug), {
      headers: { Accept: "application/json" },
      signal: AbortSignal.timeout(options.timeoutMs ?? REQUEST_TIMEOUT_MS),
      next: { revalidate: options.revalidate ?? REVALIDATE_SECONDS, tags: [`blogs:${config.clientPublicId}`, `blog:${config.clientPublicId}:${slug}`] },
    });
    if (response.status === 404) return { ok: false, kind: "not_found", message: "This article is not available" };
    if (!response.ok) return { ok: false, kind: "http", message: `The blog service responded with ${response.status}` };
    let payload;
    try {
      payload = await response.json();
    } catch {
      return { ok: false, kind: "invalid", message: "The blog service returned an unreadable response" };
    }
    if (!payload || payload.success === false || !payload.data || typeof payload.data !== "object") {
      return { ok: false, kind: "invalid", message: "The blog service returned an unexpected response" };
    }
    const article = normalizeDetail(payload.data, slug);
    // A well-formed response that is not a published article (draft, no published version) is treated as missing.
    return article ? { ok: true, article } : { ok: false, kind: "not_found", message: "This article is not available" };
  } catch (error) {
    const timedOut = error?.name === "TimeoutError" || error?.name === "AbortError";
    return { ok: false, kind: timedOut ? "timeout" : "network", message: timedOut ? "The blog service took too long to respond" : "The blog service could not be reached" };
  }
}
