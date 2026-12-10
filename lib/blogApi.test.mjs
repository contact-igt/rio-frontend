import test from "node:test";
import assert from "node:assert/strict";
import {
  PAGE_SIZE,
  buildListUrl,
  fetchBlogList,
  listingHref,
  normalizeItem,
  parseListParams,
  pickImage,
  resolveBlogApiConfig,
} from "./blogApi.mjs";

const UUID = "fdd01724-d5cc-4c03-b072-ee1be39c0132";
const OTHER_UUID = "11111111-2222-4333-8444-555555555555";
const BASE = `https://api.example.com/api/v1/public/clients/${UUID}`;
const env = { BLOG_API_BASE_URL: BASE };

const apiItem = (overrides = {}) => ({
  id: "b1",
  slug: "hello-world",
  title: "Hello World",
  excerpt: "An excerpt",
  status: "published",
  published_at: "2026-01-02T10:00:00.000Z",
  author: { name: "Dr. A" },
  featured_media: {
    original_url: "https://cdn.example.com/o.webp",
    alt_text: "alt",
    variants: { card: { url: "https://cdn.example.com/card.webp", width: 600, height: 400 } },
  },
  published_version: { content_html: "<p>SECRET BODY</p>", content_json: {}, blocks_json: [] },
  ...overrides,
});

const envelope = (items, pagination = {}) => ({
  success: true,
  message: "ok",
  data: {
    items,
    pagination: { page: 1, limit: PAGE_SIZE, total_items: items.length, total_pages: items.length ? 1 : 0, has_next_page: false, has_previous_page: false, ...pagination },
  },
});

const respond = (body, status = 200) => async () => ({ ok: status >= 200 && status < 300, status, json: async () => body });

test("config: accepts a tenant URL and extracts the UUID", () => {
  const config = resolveBlogApiConfig({ BLOG_API_BASE_URL: `${BASE}/` });
  assert.equal(config.baseUrl, BASE);
  assert.equal(config.clientPublicId, UUID);
});

test("config: rejects missing, malformed and non-tenant URLs", () => {
  for (const value of [undefined, "", "not a url", "ftp://x/api/v1/public/clients/" + UUID, "https://x.com/api/v1/public/clients/not-a-uuid", "https://x.com/api/v1/blogs", `${BASE}?client_public_id=${OTHER_UUID}`, `https://u:p@api.example.com/api/v1/public/clients/${UUID}`]) {
    assert.throws(() => resolveBlogApiConfig({ BLOG_API_BASE_URL: value }), (e) => e.kind === "config", String(value));
  }
});

test("params: only page, q and sort are honoured", () => {
  assert.deepEqual(parseListParams({ page: "3", q: "  heart   care ", sort: "oldest", client_public_id: OTHER_UUID, limit: "999" }), { page: 3, q: "heart care", sort: "oldest" });
  assert.deepEqual(parseListParams({ page: "-4", sort: "drop table" }), { page: 1, q: "", sort: "newest" });
  assert.deepEqual(parseListParams({ page: ["2", "5"], q: ["a", "b"] }), { page: 2, q: "a", sort: "newest" });
  assert.equal(parseListParams({ q: "x".repeat(500) }).q.length, 120);
});

test("url: built from fixed tenant base; visitor cannot inject client or limit", () => {
  const config = resolveBlogApiConfig(env);
  const url = new URL(buildListUrl(config, parseListParams({ page: "2", q: "knee", sort: "title", client_public_id: OTHER_UUID, limit: "500" })));
  assert.equal(url.origin + url.pathname, `${BASE}/blogs`);
  assert.equal(url.searchParams.get("page"), "2");
  assert.equal(url.searchParams.get("limit"), String(PAGE_SIZE));
  assert.equal(url.searchParams.get("view"), "summary");
  assert.equal(url.searchParams.get("search"), "knee");
  assert.equal(url.searchParams.get("sort_by"), "title");
  assert.equal(url.searchParams.get("sort_order"), "asc");
  assert.equal(url.searchParams.has("client_public_id"), false);
  assert.ok(!url.href.includes(OTHER_UUID));
});

test("image: prefers card variant, falls back to original, rejects unsafe schemes", () => {
  assert.equal(pickImage(apiItem().featured_media).url, "https://cdn.example.com/card.webp");
  assert.equal(pickImage({ original_url: "https://cdn.example.com/o.webp" }).url, "https://cdn.example.com/o.webp");
  assert.equal(pickImage({ original_url: "javascript:alert(1)", variants: { card: { url: "data:text/html,x" } } }), null);
  assert.equal(pickImage(null), null);
});

test("normalizeItem: drops drafts and invalid items; never carries article content", () => {
  assert.equal(normalizeItem(apiItem({ status: "draft" })), null);
  assert.equal(normalizeItem(apiItem({ slug: "../evil" })), null);
  assert.equal(normalizeItem(apiItem({ title: "" })), null);
  const item = normalizeItem(apiItem());
  assert.equal(item.slug, "hello-world");
  assert.equal(item.author, "Dr. A");
  assert.ok(!JSON.stringify(item).includes("SECRET BODY"));
});

test("fetch: success returns normalized items + pagination and uses tenant tag", async () => {
  let seen;
  const result = await fetchBlogList({ page: "1" }, {
    env,
    fetchImpl: async (url, init) => {
      seen = { url, init };
      return { ok: true, status: 200, json: async () => envelope([apiItem(), apiItem({ id: "b2", slug: "draft-one", status: "draft" })], { total_items: 2 }) };
    },
  });
  assert.equal(result.ok, true);
  assert.equal(result.items.length, 1);
  assert.equal(result.pagination.totalItems, 2);
  assert.deepEqual(seen.init.next.tags, [`blogs:${UUID}`]);
  assert.ok(seen.url.startsWith(`${BASE}/blogs?`));
});

test("fetch: empty list is ok with zero items", async () => {
  const result = await fetchBlogList({}, { env, fetchImpl: respond(envelope([])) });
  assert.equal(result.ok, true);
  assert.equal(result.items.length, 0);
  assert.equal(result.pagination.totalPages, 0);
});

test("fetch: pagination flags are passed through", async () => {
  const result = await fetchBlogList({ page: "2" }, { env, fetchImpl: respond(envelope([apiItem()], { page: 2, total_items: 20, total_pages: 3, has_next_page: true, has_previous_page: true })) });
  assert.deepEqual(result.pagination, { page: 2, totalItems: 20, totalPages: 3, hasNext: true, hasPrevious: true });
});

test("fetch: errors never fall back to content", async () => {
  const cases = [
    [{ env: {}, fetchImpl: respond({}) }, "config"],
    [{ env, fetchImpl: respond({}, 404) }, "not_found"],
    [{ env, fetchImpl: respond({}, 500) }, "http"],
    [{ env, fetchImpl: respond({ success: true, data: {} }) }, "invalid"],
    [{ env, fetchImpl: respond({ success: false, message: "no" }) }, "invalid"],
    [{ env, fetchImpl: async () => { throw new TypeError("fetch failed"); } }, "network"],
    [{ env, fetchImpl: async () => { const e = new Error("t"); e.name = "TimeoutError"; throw e; } }, "timeout"],
    [{ env, fetchImpl: async () => ({ ok: true, status: 200, json: async () => { throw new SyntaxError("bad"); } }) }, "invalid"],
  ];
  for (const [options, kind] of cases) {
    const result = await fetchBlogList({}, options);
    assert.equal(result.ok, false, kind);
    assert.equal(result.kind, kind);
    assert.equal(result.items, undefined);
  }
});

test("listingHref keeps only whitelisted state", () => {
  assert.equal(listingHref({}), "/blog");
  assert.equal(listingHref({ page: 2, q: "knee", sort: "oldest" }), "/blog?page=2&q=knee&sort=oldest");
  assert.equal(listingHref({ page: 1, q: "a b" }), "/blog?q=a+b");
});

test("summary response (real backend contract, no published_version) normalizes into listing cards", async () => {
  const summaryItem = {
    id: "1001",
    title: "Summary Article",
    slug: "summary-article",
    excerpt: "Short excerpt",
    status: "published",
    featured_media: { id: "7", original_url: "https://cdn.example.com/o.webp", variants: { card: { url: "https://cdn.example.com/card.webp", width: 600, height: 400 }, hero: { url: "https://cdn.example.com/hero.webp" } }, alt_text: "alt", status: "active" },
    author: { id: "5", name: "Dr. Summary" },
    published_at: "2026-01-05T00:00:00.000Z",
    updated_at: "2026-02-05T00:00:00.000Z",
  };
  const result = await fetchBlogList({}, { env, fetchImpl: respond(envelope([summaryItem], { total_items: 1 })) });
  assert.equal(result.ok, true);
  assert.deepEqual(result.items[0], {
    id: "1001", slug: "summary-article", title: "Summary Article", excerpt: "Short excerpt", author: "Dr. Summary",
    publishedAt: "2026-01-05T00:00:00.000Z",
    updatedAt: "2026-02-05T00:00:00.000Z",
    image: { url: "https://cdn.example.com/card.webp", width: 600, height: 400, alt: "alt" },
  });
});
