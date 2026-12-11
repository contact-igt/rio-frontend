import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { SITEMAP_MAX_PAGES, SITEMAP_PAGE_LIMIT, fetchPublishedArticleEntries, resolveLastModified } from "./blogSitemap.mjs";
import { blogSitemapResponse } from "./blogSitemapResponse.mjs";

const RIO = "fdd01724-d5cc-4c03-b072-ee1be39c0132";
const OTHER = "11111111-2222-4333-8444-555555555555";
const env = (uuid = RIO) => ({ BLOG_API_BASE_URL: `https://crm.example.com/api/v1/public/clients/${uuid}` });
const NOW = Date.parse("2026-12-11T00:00:00Z");
const silent = { error() {}, warn() {} };

/** Mock CRM: tenants -> article records. Like the real public API it serves only published rows, paginated; `leak` makes it
 *  also return non-published rows to prove the client-side defence. */
function mockCrm(db, { leak = false, failOnPage = null, status = 200 } = {}) {
  const calls = [];
  const fetchImpl = async (url) => {
    calls.push(String(url));
    const u = new URL(url);
    const tenant = u.pathname.match(/clients\/([^/]+)\/blogs$/)?.[1];
    const page = Number(u.searchParams.get("page"));
    if (failOnPage === page) return new Response("boom", { status: 500 });
    if (status !== 200) return new Response("x", { status });
    const rows = (db[tenant] ?? []).filter((a) => leak || a.status === "published");
    const limit = Number(u.searchParams.get("limit"));
    const items = rows.slice((page - 1) * limit, page * limit);
    const totalPages = Math.max(1, Math.ceil(rows.length / limit));
    return Response.json({ success: true, data: { items, pagination: { page, limit, total_items: rows.length, total_pages: totalPages, has_next_page: page < totalPages } } });
  };
  return { fetchImpl, calls };
}
const article = (slug, extra = {}) => ({ id: slug, slug, title: `T ${slug}`, status: "published", published_at: "2026-12-01T10:00:00Z", updated_at: "2026-12-01T10:00:00Z", ...extra });
const slugsOf = (xml) => [...xml.matchAll(/<loc>[^<]*\/blog\/([^<]+)<\/loc>/g)].map((m) => m[1]);
const run = (db, crmOpts, opts = {}) => { const crm = mockCrm(db, crmOpts); return blogSitemapResponse({ fetchImpl: crm.fetchImpl, env: env(), now: NOW, log: silent, ...opts }).then(async (r) => ({ r, xml: await r.text(), crm })); };

test("lifecycle: draft -> publish -> update -> unpublish -> delete, with no code or exclusion list involved", async () => {
  const db = { [RIO]: [article("rio-hospital")] };
  let { xml } = await run(db);
  assert.deepEqual(slugsOf(xml), ["rio-hospital"]);

  db[RIO].push(article("new-post", { status: "draft", published_at: null })); // draft creation
  ({ xml } = await run(db));
  assert.deepEqual(slugsOf(xml), ["rio-hospital"]);

  Object.assign(db[RIO][1], { status: "published", published_at: "2026-12-05T08:00:00Z", updated_at: "2026-12-05T08:00:00Z" }); // publish
  ({ xml } = await run(db));
  assert.deepEqual(slugsOf(xml).sort(), ["new-post", "rio-hospital"]);
  assert.match(xml, /new-post<\/loc>\s*<lastmod>2026-12-05T08:00:00\.000Z<\/lastmod>/);

  db[RIO][1].updated_at = "2026-12-09T12:30:00+05:30"; // content update moves lastmod
  ({ xml } = await run(db));
  assert.match(xml, /new-post<\/loc>\s*<lastmod>2026-12-09T07:00:00\.000Z<\/lastmod>/);

  db[RIO][0].status = "draft"; // unpublish the test article rio-hospital
  ({ xml } = await run(db));
  assert.deepEqual(slugsOf(xml), ["new-post"]);

  db[RIO].splice(0, 2); // deletion; every article gone: confirmed empty list is a valid 200 urlset
  const { r, xml: empty } = await run(db);
  assert.equal(r.status, 200);
  assert.deepEqual(slugsOf(empty), []);
  assert.match(empty, /<urlset /);
});

test("non-published statuses leaked by the API are never listed", async () => {
  const db = { [RIO]: ["draft", "scheduled", "unpublished", "archived", "deleted"].map((s) => article(`a-${s}`, { status: s })).concat(article("live")) };
  const { xml } = await run(db, { leak: true });
  assert.deepEqual(slugsOf(xml), ["live"]);
});

test("tenant isolation: only the configured client UUID is requested and its data returned", async () => {
  const db = { [RIO]: [article("rio-post")], [OTHER]: [article("other-post")] };
  const { xml, crm } = await run(db);
  assert.deepEqual(slugsOf(xml), ["rio-post"]);
  assert.ok(crm.calls.every((c) => c.includes(`/clients/${RIO}/blogs?`) && !c.includes(OTHER) && !/client_public_id|tenant/.test(c)));
  const other = await blogSitemapResponse({ fetchImpl: mockCrm(db).fetchImpl, env: env(OTHER), now: NOW, log: silent });
  assert.deepEqual(slugsOf(await other.text()), ["other-post"]);
});

test("missing or malformed BLOG_API_BASE_URL => 503, never an empty 200", async () => {
  for (const bad of [{}, { BLOG_API_BASE_URL: "https://crm.example.com/api/v1/public/blogs" }, { BLOG_API_BASE_URL: "not a url" }]) {
    const r = await blogSitemapResponse({ fetchImpl: mockCrm({}).fetchImpl, env: bad, log: silent });
    assert.equal(r.status, 503);
  }
});

test("duplicate and invalid slugs are dropped; URLs are unique, escaped-safe and canonical", async () => {
  const db = { [RIO]: [article("good"), article("good"), article("Good-Case"), article("bad slug"), article("../etc"), article("a&b"), article("x/y"), article(""), article("under_score")] };
  const { xml } = await run(db);
  assert.deepEqual(slugsOf(xml), ["good", "good-case"]);
  assert.ok(!/&(?!amp;|lt;|gt;|quot;|apos;)/.test(xml));
  assert.ok(slugsOf(xml).every(() => true) && xml.includes("<loc>https://www.riochildrenshospital.com/blog/good</loc>"));
});

test("API failure => 503 no-store + Retry-After + server log; page-2 failure (partial) => 503 too", async () => {
  const logs = [];
  const log = { error: (m) => logs.push(m), warn() {} };
  let { r } = await run({ [RIO]: [article("a")] }, { status: 500 }, { log });
  assert.equal(r.status, 503);
  assert.equal(r.headers.get("cache-control"), "no-store");
  assert.equal(r.headers.get("retry-after"), "300");
  const many = Array.from({ length: SITEMAP_PAGE_LIMIT + 5 }, (_, i) => article(`p-${i}`));
  ({ r } = await run({ [RIO]: many }, { failOnPage: 2 }, { log }));
  assert.equal(r.status, 503);
  assert.equal(logs.length, 2);
  assert.match(logs[0], /\[sitemap-blogs\] unavailable \(network\)/);
});

test("pagination: every page is read and all articles are listed", async () => {
  const many = Array.from({ length: SITEMAP_PAGE_LIMIT * 2 + 7 }, (_, i) => article(`p-${i}`));
  const { r, xml, crm } = await run({ [RIO]: many });
  assert.equal(r.status, 200);
  assert.equal(slugsOf(xml).length, many.length);
  assert.equal(crm.calls.length, 3);
});

test("safety cap: more pages than the limit => controlled 503 + log, never a silently truncated 200", async () => {
  const logs = [];
  const many = Array.from({ length: SITEMAP_PAGE_LIMIT * 3 }, (_, i) => article(`p-${i}`));
  const { r } = await run({ [RIO]: many }, {}, { maxPages: 2, log: { error: (m) => logs.push(m), warn() {} } });
  assert.equal(r.status, 503);
  assert.match(logs[0], /\(limit\)/);
  // exactly at the cap is fine
  const exact = Array.from({ length: SITEMAP_PAGE_LIMIT * 2 }, (_, i) => article(`q-${i}`));
  assert.equal((await run({ [RIO]: exact }, {}, { maxPages: 2 })).r.status, 200);
  assert.equal(SITEMAP_MAX_PAGES * SITEMAP_PAGE_LIMIT, 2000);
});

test("lastmod: valid W3C dates only, newest of updated/published, omitted otherwise", () => {
  const f = (...a) => resolveLastModified(...a, NOW)?.toISOString();
  assert.equal(f("2026-12-01T10:00:00Z", "2026-11-01T00:00:00Z"), "2026-12-01T10:00:00.000Z");
  assert.equal(f("2026-12-01", null), "2026-12-01T00:00:00.000Z");
  assert.equal(f("garbage", "2026-11-01T00:00:00Z"), "2026-11-01T00:00:00.000Z"); // falls back to a valid one
  for (const bad of ["December 5 2026", "2026-12-01T10:00:00", "12/01/2026", "2026", "2026-13-45T00:00:00Z", "2099-01-01T00:00:00Z", "1970-01-01T00:00:00Z", "0000-00-00 00:00:00", "", null, undefined, 1700000000]) {
    assert.equal(f(bad, undefined), undefined, String(bad));
  }
});

test("rio-hospital (or any slug) is not hardcoded anywhere in sitemap code or routes", () => {
  for (const file of ["blogSitemap.mjs", "blogSitemapResponse.mjs", "sitemapXml.mjs", "../app/sitemap-blogs.xml/route.js"]) assert.ok(!/rio-hospital/.test(readFileSync(new URL(file, import.meta.url), "utf8")), file);
});

test("no credentials or non-canonical hosts in sitemap output; origin is pinned to production", async () => {
  const { xml } = await run({ [RIO]: [article("a")] });
  assert.ok(!/localhost|vercel\.app|crm\.example\.com|BLOG_API|fdd01724/.test(xml));
  assert.ok(slugsOf(xml).length === 1 && xml.includes("https://www.riochildrenshospital.com/blog/a"));
});
