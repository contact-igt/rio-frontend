import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { SITEMAP_MAX_PAGES, composeSitemap, fetchPublishedArticleEntries } from "./blogSitemap.mjs";
import { buildArticleJsonLd, serializeJsonLd } from "./blogJsonLd.mjs";
import { buildArticleMetadata, buildListingMetadata } from "./blogSeo.mjs";
import { normalizeDetail } from "./blogApi.mjs";
import { detail } from "./blogFixtures.mjs";

const UUID = "fdd01724-d5cc-4c03-b072-ee1be39c0132";
const BASE = `https://api.example.com/api/v1/public/clients/${UUID}`;
const env = { BLOG_API_BASE_URL: BASE };
const SITE = "https://www.riochildrenshospital.com";
const item = (slug, extra = {}) => ({ id: slug, slug, title: `Title ${slug}`, status: "published", published_at: "2026-01-01T00:00:00.000Z", updated_at: "2026-02-01T00:00:00.000Z", ...extra });
const pageOf = (items, page, totalPages) => ({ success: true, message: "ok", data: { items, pagination: { page, limit: 100, total_items: items.length, total_pages: totalPages, has_next_page: page < totalPages, has_previous_page: page > 1 } } });
const reply = (body, status = 200) => ({ ok: status < 300, status, json: async () => body });

/* ------------------------------------------------------- sitemap ------------------------------------------------------- */

test("sitemap: zero published articles is a confirmed empty list", async () => {
  const result = await fetchPublishedArticleEntries({ env, fetchImpl: async () => reply(pageOf([], 1, 0)) });
  assert.deepEqual(result, { ok: true, complete: true, entries: [] });
});

test("sitemap: paginates through every page with the summary view, bounded page size and tenant URL", async () => {
  const urls = [];
  const pages = { 1: [item("a"), item("b")], 2: [item("c")], 3: [item("d", { updated_at: null })] };
  const result = await fetchPublishedArticleEntries({ env, fetchImpl: async (url, init) => {
    urls.push({ url, tags: init.next.tags, revalidate: init.next.revalidate });
    return reply(pageOf(pages[new URL(url).searchParams.get("page")], Number(new URL(url).searchParams.get("page")), 3));
  } });
  assert.equal(result.complete, true);
  assert.deepEqual(result.entries.map((e) => e.slug), ["a", "b", "c", "d"]);
  assert.equal(urls.length, 3);
  for (const { url, tags, revalidate } of urls) {
    const parsed = new URL(url);
    assert.equal(parsed.origin + parsed.pathname, `${BASE}/blogs`);
    assert.equal(parsed.searchParams.get("view"), "summary");
    assert.equal(parsed.searchParams.get("limit"), "100");
    assert.deepEqual(tags, [`blogs:${UUID}`]);
    assert.equal(revalidate, 3600);
  }
  assert.equal(result.entries[0].lastModified.toISOString(), "2026-02-01T00:00:00.000Z");
  assert.equal(result.entries[3].lastModified.toISOString(), "2026-01-01T00:00:00.000Z", "falls back to published_at");
});

test("sitemap: drafts, unpublished, invalid slugs, bad dates and duplicate URLs are excluded", async () => {
  const items = [item("ok-one"), item("draft-one", { status: "draft" }), item("gone", { status: "unpublished" }), item("Bad Slug"), item("../evil"), item("ok-one"), item("OK-TWO"), item("no-dates", { published_at: "nope", updated_at: "nope" }), { title: "no slug" }, null];
  const result = await fetchPublishedArticleEntries({ env, fetchImpl: async () => reply(pageOf(items, 1, 1)) });
  assert.deepEqual(result.entries.map((e) => e.slug), ["ok-one", "ok-two", "no-dates"]);
  assert.equal(result.entries[2].lastModified, undefined);
});

test("sitemap: an outage is an error, never an empty list", async () => {
  const cases = [
    async () => reply({}, 500),
    async () => reply({ success: false }),
    async () => { throw new TypeError("fetch failed"); },
    async () => { const e = new Error("t"); e.name = "TimeoutError"; throw e; },
    async () => ({ ok: true, status: 200, json: async () => { throw new SyntaxError("x"); } }),
  ];
  for (const fetchImpl of cases) {
    const result = await fetchPublishedArticleEntries({ env, fetchImpl });
    assert.equal(result.ok, false);
  }
  assert.equal((await fetchPublishedArticleEntries({ env: {}, fetchImpl: async () => reply({}) })).ok, false);
});

test("sitemap: a failure after page 1 keeps what was read and flags the list as partial", async () => {
  const result = await fetchPublishedArticleEntries({ env, fetchImpl: async (url) => (new URL(url).searchParams.get("page") === "1" ? reply(pageOf([item("a")], 1, 2)) : reply({}, 502)) });
  assert.equal(result.ok, true);
  assert.equal(result.complete, false);
  assert.deepEqual(result.entries.map((e) => e.slug), ["a"]);
});

test("sitemap: requests are bounded even if the API keeps reporting more pages", async () => {
  let calls = 0;
  const result = await fetchPublishedArticleEntries({ env, fetchImpl: async (url) => { calls += 1; const page = Number(new URL(url).searchParams.get("page")); return reply(pageOf([item(`p${page}`)], page, 9999)); } });
  assert.equal(calls, SITEMAP_MAX_PAGES);
  assert.equal(result.complete, false);
});

test("sitemap: composition keeps every site page, adds /blog and articles, survives an outage", () => {
  const paths = ["", "/about", "/blog"];
  const ok = composeSitemap({ siteUrl: SITE, paths, articles: { ok: true, complete: true, entries: [{ slug: "x", lastModified: new Date("2026-01-01") }] } });
  assert.deepEqual(ok.entries.map((e) => e.url), [SITE, `${SITE}/about`, `${SITE}/blog`, `${SITE}/blog/x`]);
  assert.ok(ok.entries[3].lastModified instanceof Date);
  assert.equal(ok.warning, null);
  const down = composeSitemap({ siteUrl: SITE, paths, articles: { ok: false, kind: "network", message: "x" } });
  assert.deepEqual(down.entries.map((e) => e.url), [SITE, `${SITE}/about`, `${SITE}/blog`]);
  assert.match(down.warning, /omitted/);
});

test("sitemap.js keeps all pre-existing entries, adds /blog, and uses the fixed tenant helper only", () => {
  const source = readFileSync("app/sitemap.js", "utf8");
  const paths = [...source.matchAll(/^\s+"(\/?[^"]*)",$/gm)].map((m) => m[1]);
  assert.equal(paths.length, 26, "25 existing paths + /blog");
  for (const existing of ["", "/about", "/about/chairman", "/contact", "/doctors", "/services/nicu", "/treatments", "/womens-hospital-madurai"]) assert.ok(paths.includes(existing), existing);
  assert.ok(paths.includes("/blog"));
  assert.ok(/fetchPublishedArticleEntries\(\)/.test(source), "no client/override argument");
  assert.ok(!/searchParams|headers|cookies/.test(source));
});

/* ---------------------------------------------- robots / navigation (static) ---------------------------------------------- */

test("robots.js permits public blog indexing", () => {
  const source = readFileSync("app/robots.js", "utf8");
  assert.match(source, /allow: "\/"/);
  assert.ok(!/disallow/i.test(source));
});

const walk = (dir) => readdirSync(dir).flatMap((name) => { const full = join(dir, name); return statSync(full).isDirectory() ? walk(full) : [full]; });

test("navigation: every page with a desktop nav links to /blog, and so do the mobile menu and footer", () => {
  const pages = walk("components").filter((f) => f.endsWith(".jsx") && /className="nav"/.test(readFileSync(f, "utf8")));
  assert.ok(pages.length >= 20, `found ${pages.length} pages`);
  for (const file of pages) {
    const source = readFileSync(file, "utf8");
    assert.match(source, /<a href="\/blog"[^>]*>Blog<\/a>/, `${file} missing Blog link`);
    assert.ok(source.indexOf('href="/blog"') < source.indexOf('href="/contact"'), `${file}: Blog sits before Contact`);
    assert.match(source, /href="\/contact"[^>]*>Contact<\/a>/, `${file}: Contact kept`);
  }
  assert.match(readFileSync("components/shared/MobileNav.jsx", "utf8"), /className="mnav-link" href="\/blog"/);
  assert.match(readFileSync("components/shared/SiteFooter.jsx", "utf8"), /href="\/blog"/);
});

test("navigation: all pre-existing items are still present in the mobile menu", () => {
  const mobile = readFileSync("components/shared/MobileNav.jsx", "utf8");
  for (const href of ["/", "/about", "/doctors", "/about/chairman", "/about/management", "/paediatric-super-specialities", "/facilities", "/book-vaccine", "/treatments", "/contact"]) assert.ok(mobile.includes(`href="${href}"`), href);
});

test("blog header opens the mobile menu through MobileNav's real `open` prop", () => {
  const header = readFileSync("components/blog/BlogHeader.jsx", "utf8");
  assert.match(header, /<MobileNav open=\{menuOpen\}/);
  assert.match(readFileSync("components/shared/MobileNav.jsx", "utf8"), /export default function MobileNav\(\{\s*open,/);
  assert.match(header, /<a href="\/blog" className=\{blogActive \? "active" : undefined\}>Blog<\/a>/);
});

/* ---------------------------------------------------- structured data ---------------------------------------------------- */

const article = (overrides, version) => normalizeDetail(detail(overrides, version), "sample-article");

test("json-ld: BlogPosting + BreadcrumbList use only real published fields", () => {
  const ld = buildArticleJsonLd(article(), SITE);
  assert.equal(ld["@context"], "https://schema.org");
  const [posting, crumbs] = ld["@graph"];
  assert.equal(posting["@type"], "BlogPosting");
  assert.equal(posting.url, `${SITE}/blog/sample-article`);
  assert.equal(posting.headline, "SEO Title");
  assert.equal(posting.description, "SEO description");
  assert.deepEqual(posting.image, ["https://cdn.example.com/hero.webp"]);
  assert.equal(posting.datePublished, "2026-02-03T10:00:00.000Z");
  assert.equal(posting.dateModified, "2026-02-04T10:00:00.000Z");
  assert.deepEqual(posting.author, { "@type": "Person", name: "Dr. Rio" });
  assert.equal(posting.mainEntityOfPage["@id"], posting.url);
  assert.equal(crumbs["@type"], "BreadcrumbList");
  assert.deepEqual(crumbs.itemListElement.map((i) => [i.position, i.name, i.item]), [[1, "Home", `${SITE}/`], [2, "Blog", `${SITE}/blog`], [3, "Sample Article", `${SITE}/blog/sample-article`]]);
  for (const key of ["reviewer", "reviewedBy", "medicalAudience"]) assert.ok(!(key in posting));
});

test("json-ld: missing author, dates and image are omitted, never invented; reviewer data never leaks", () => {
  const bare = article({ author: null, published_at: null, updated_at: null, featured_media: null }, { seo_title: null, seo_description: null });
  const [posting] = buildArticleJsonLd(bare, SITE)["@graph"];
  for (const key of ["author", "datePublished", "dateModified", "image"]) assert.ok(!(key in posting), key);
  assert.equal(posting.headline, "Sample Article");
  assert.equal(posting.description, "Excerpt");
  assert.ok(!serializeJsonLd(buildArticleJsonLd(article(), SITE)).includes("Dr. A"), "template_1 reviewer Dr. A not exposed");
});

test("json-ld: serialization cannot break out of the script tag", () => {
  const hostile = article({}, { title: "</script><script>alert(1)</script>", seo_title: "</script><img src=x onerror=1>" });
  const out = serializeJsonLd(buildArticleJsonLd(hostile, SITE));
  assert.ok(!out.includes("</script"));
  assert.ok(!out.includes("<"));
  assert.equal(JSON.parse(out)["@graph"][0]["@type"], "BlogPosting");
});

/* ------------------------------------------------------- metadata ------------------------------------------------------- */

test("listing metadata: indexable, self-canonical; search/sort/failed loads are noindex", () => {
  const base = buildListingMetadata({ page: 1, q: "", sort: "newest" }, true);
  assert.equal(base.alternates.canonical, "/blog");
  assert.deepEqual(base.robots, { index: true, follow: true });
  assert.equal(base.openGraph.url, "/blog");
  assert.equal(base.twitter.card, "summary");
  assert.equal(buildListingMetadata({ page: 3, q: "", sort: "newest" }, true).alternates.canonical, "/blog?page=3");
  assert.equal(buildListingMetadata({ page: 1, q: "knee", sort: "newest" }, true).robots.index, false);
  assert.equal(buildListingMetadata({ page: 1, q: "", sort: "oldest" }, true).robots.index, false);
  assert.equal(buildListingMetadata({ page: 1, q: "", sort: "newest" }, false).robots.index, false);
});

test("article metadata keeps the RIO canonical, Open Graph and Twitter tags", () => {
  const meta = buildArticleMetadata(article());
  assert.equal(meta.alternates.canonical, "/blog/sample-article");
  assert.equal(meta.openGraph.url, "/blog/sample-article");
  assert.equal(meta.twitter.card, "summary_large_image");
});

test("error and unavailable article pages are not indexable", () => {
  const page = readFileSync("app/blog/[slug]/page.jsx", "utf8");
  assert.match(page, /robots: \{ index: false, follow: false \}/);
  assert.match(readFileSync("app/blog/[slug]/not-found.jsx", "utf8"), /robots: \{ index: false/);
});
