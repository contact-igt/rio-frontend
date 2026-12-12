import test from "node:test";
import assert from "node:assert/strict";
import { fetchBlogDetail, normalizeDetail, normalizeSlug } from "./blogApi.mjs";
import { buildArticleModel } from "./blogArticle.mjs";
import { detail, customLayout, customDoc, blocksDoc } from "./blogFixtures.mjs";

const UUID = "fdd01724-d5cc-4c03-b072-ee1be39c0132";
const BASE = `https://api.example.com/api/v1/public/clients/${UUID}`;
const env = { BLOG_API_BASE_URL: BASE };
const respond = (body, status = 200) => async () => ({ ok: status >= 200 && status < 300, status, json: async () => body });
const envelope = (data) => ({ success: true, message: "ok", data });

/* ---------------------------------------------------- API service ---------------------------------------------------- */

test("slug: only plain kebab-case is requested; visitors cannot traverse or inject", async () => {
  assert.equal(normalizeSlug("Hello-World"), "hello-world");
  for (const bad of ["", "a/b", "../x", "a b", "a?x=1", "a%2fb", "-a", "a--b", "x".repeat(300), undefined]) assert.equal(normalizeSlug(bad), null, String(bad));
  let called = false;
  const result = await fetchBlogDetail("../../clients/other", { env, fetchImpl: async () => { called = true; return respond({})(); } });
  assert.equal(called, false);
  assert.equal(result.kind, "not_found");
});

test("detail: requests only the fixed tenant URL with tenant-specific cache tags", async () => {
  let seen;
  const result = await fetchBlogDetail("Dry-Eye-Care", { env, fetchImpl: async (url, init) => { seen = { url, init }; return respond(envelope(detail({ slug: "dry-eye-care" })))(); } });
  assert.equal(result.ok, true);
  assert.equal(seen.url, `${BASE}/blogs/dry-eye-care`);
  assert.deepEqual(seen.init.next.tags, [`blogs:${UUID}`, `blog:${UUID}:dry-eye-care`]);
});

test("detail: missing, draft and unpublished articles are not_found", async () => {
  const cases = [
    respond({}, 404),
    respond(envelope(detail({ status: "draft" }))),
    respond(envelope(detail({ published_version: null }))),
    respond(envelope(detail({ slug: "another-article" }))), // API answered with a different article than requested
  ];
  for (const fetchImpl of cases) assert.equal((await fetchBlogDetail("sample-article", { env, fetchImpl })).kind, "not_found");
});

test("detail: upstream failures are errors, never fallback content", async () => {
  const cases = [
    [respond({}, 500), "http"],
    [respond({ success: false }), "invalid"],
    [async () => { throw new TypeError("x"); }, "network"],
    [async () => { const e = new Error("t"); e.name = "TimeoutError"; throw e; }, "timeout"],
  ];
  for (const [fetchImpl, kind] of cases) {
    const result = await fetchBlogDetail("sample-article", { env, fetchImpl });
    assert.equal(result.ok, false);
    assert.equal(result.kind, kind);
  }
  assert.equal((await fetchBlogDetail("sample-article", { env: {}, fetchImpl: respond({}) })).kind, "config");
});

test("normalizeDetail: maps SEO, template, author, dates and the hero image variant", () => {
  const article = normalizeDetail(detail(), "sample-article");
  assert.equal(article.title, "Sample Article");
  assert.equal(article.author, "Dr. Rio");
  assert.equal(article.seo.title, "SEO Title");
  assert.equal(article.seo.description, "SEO description");
  assert.equal(article.image.url, "https://cdn.example.com/hero.webp");
  assert.deepEqual([article.template.key, article.template.version], ["template_1", 2]);
});

test("normalizeDetail: hides a top-level featured image that differs from the published version", () => {
  const article = normalizeDetail(detail({}, { featured_media_id: "published-image" }), "sample-article");
  assert.equal(article.image, null);
  const matching = normalizeDetail(detail({}, { featured_media_id: "hero" }), "sample-article");
  assert.equal(matching.image.url, "https://cdn.example.com/hero.webp");
});

/* ---------------------------------------------- template view models ---------------------------------------------- */

const model = (overrides, version = {}) => buildArticleModel(normalizeDetail(detail(overrides, version), "sample-article"));

test("template_1 v1: plain article with sanitized content", () => {
  const m = model({}, { template_key: "template_1", template_version: 1, content_html: '<p>Hi</p><script>x()</script>' });
  assert.equal(m.kind, "plain");
  assert.equal(m.fallback, false);
  assert.equal(m.html, "<p>Hi</p>");
});

test("template_1 v2: every block is resolved and unsafe values are dropped", () => {
  const m = model({}, { template_key: "template_1", template_version: 2, blocks_json: blocksDoc() });
  assert.equal(m.kind, "template_1_v2");
  const b = m.blocks;
  assert.equal(b.hero.category, "Pediatrics");
  assert.deepEqual(b.hero.breadcrumb, ["Home", "Blog"]);
  assert.equal(b.hero.reviewer, "Dr. A, MD");
  assert.equal(b.hero.readingTime, "5 min read");
  assert.deepEqual(b.takeaways.items, ["Point one", "Point two"]);
  assert.equal(b.comparison.items.length, 1, "needs title, description and image in v2");
  assert.equal(b.comparison.items[0].image.url, "https://cdn.example.com/cmp-content.webp");
  assert.equal(b.numbered.items.length, 2);
  assert.equal(b.expert.name, "Dr. Expert");
  assert.equal(b.expert.profileUrl, null, "javascript: profile URL removed");
  assert.equal(b.cta.primary.url, "https://rio.example.com/book");
  assert.equal(b.cta.secondary, null, "javascript: CTA URL removed");
  assert.equal(b.faq.items.length, 1);
  assert.ok(b.disclaimer.includes("educational"));
  assert.ok(m.html.includes("<h2"));
});

test("template_1 v2: disabled blocks do not render", () => {
  const doc = blocksDoc();
  for (const key of ["key_takeaways", "numbered_list", "image_comparison", "expert_quote", "medical_cta", "faq"]) doc.blocks[key].enabled = false;
  const b = model({}, { template_key: "template_1", template_version: 2, blocks_json: doc }).blocks;
  for (const key of ["takeaways", "comparison", "numbered", "expert", "cta", "faq"]) assert.equal(b[key], null, key);
});

test("template_1 v2: an absent share block stays hidden and URL breadcrumbs use known labels", () => {
  const doc = blocksDoc();
  delete doc.blocks.share;
  doc.blocks.hero.breadcrumb = ["/", "/blog", "/unrecognized-path", "https://example.net/elsewhere", "Eye health"];
  const b = model({}, { template_key: "template_1", template_version: 2, blocks_json: doc }).blocks;
  assert.equal(b.share, false);
  assert.deepEqual(b.hero.breadcrumb, ["Home", "Blog", "Eye health"]);
});

test("template_2: blocks, sidebar and a toc that follows article headings", () => {
  const m = model({}, { template_key: "template_2", template_version: 1, blocks_json: blocksDoc() });
  assert.equal(m.kind, "template_2");
  const ids = m.toc.map((item) => item.id);
  assert.ok(ids.includes("key-takeaways") && ids.includes("article-introduction") && ids.includes("frequently-asked-questions"));
  assert.ok(ids.includes("what-is-it"), "rich-text heading in toc");
  assert.equal(m.sidebar.book.url, "/book-appointment");
  assert.equal(m.sidebar.call.url, "tel:+919999999999");
  assert.equal(m.blocks.comparison.items.length, 2, "v1 template 2 only needs a title or description");
});

test("unknown template version, invalid custom template and unusable layout fall back to the plain article", () => {
  assert.deepEqual([model({}, { template_key: "template_2", template_version: 9 }).kind, model({}, { template_key: "template_2", template_version: 9 }).fallback], ["plain", true]);
  assert.equal(model({}, { template_key: "mystery", template_version: 1 }).fallback, true);
  assert.equal(model({}, { template_key: "custom_template", template_version: 1, template_invalid: true, template_config_json: customLayout() }).fallback, true);
  assert.equal(model({}, { template_key: "custom_template", template_version: 1, template_config_json: { schemaVersion: 2, sections: [] } }).fallback, true);
});

/* ---------------------------------------------- published custom template ---------------------------------------------- */

const custom = (layout = customLayout(), doc = customDoc()) => model({}, { template_key: "custom_template", template_version: 1, template_config_json: layout, blocks_json: doc });
const nodeTypes = (m) => m.sections.flatMap((s) => s.slots.flatMap((slot) => slot.nodes.map((n) => n.type)));

test("custom template: renders content, system and structural components from the published snapshot", () => {
  const m = custom();
  assert.equal(m.kind, "custom");
  const types = nodeTypes(m);
  for (const type of ["hero", "rich_article_content", "key_takeaways", "image_comparison", "numbered_list", "expert_quote", "medical_cta", "faq", "table", "medical_disclaimer", "share", "article_table_of_contents", "appointment_card", "divider", "spacer"]) {
    assert.ok(types.includes(type), `${type} missing in ${types}`);
  }
  assert.equal(m.page.contentWidth, "wide");
});

test("custom template: skips unknown components and those without public data (feedback now renders, Phase 08)", () => {
  const types = nodeTypes(custom());
  for (const gone of ["mystery_widget", "blog_categories", "recent_related_blogs"]) assert.ok(!types.includes(gone), gone);
});

test("custom template: per-instance content, table limits, URL validation and settings fallbacks", () => {
  const m = custom();
  const nodes = m.sections.flatMap((s) => s.slots.flatMap((slot) => slot.nodes));
  const table = nodes.find((n) => n.type === "table");
  assert.deepEqual(table.model.headers, ["Feature", "A", "B"]);
  assert.equal(table.model.rows.length, 2);
  assert.equal(table.settings.variant, "striped", "invalid variant falls back to default");
  assert.equal(nodes.find((n) => n.type === "appointment_card").url, "https://rio.example.com/appointments");
  assert.equal(nodes.find((n) => n.type === "medical_cta").model.primary.url, "tel:+919999999999");
  const main = nodes.find((n) => n.type === "rich_article_content" && n.html.includes("id="));
  assert.ok(main, "main content gets heading ids");
  const second = nodes.filter((n) => n.type === "rich_article_content")[1];
  assert.ok(!second.html.includes("<script"), "instance html is sanitized");
});

test("custom template: article header style moves the Hero into the first column and drops emptied sections", () => {
  const doc = customDoc();
  doc.custom_instances.hero1.header_style = "article";
  const m = custom(customLayout(), doc);
  const host = m.sections.find((s) => s.layout === "content_sidebar");
  assert.equal(host.slots[0].nodes[0].type, "hero");
  assert.equal(nodeTypes(m).filter((t) => t === "hero").length, 1);
  assert.ok(!m.sections.some((s) => s.id === "hero-only"), "hero-only section removed");
});

test("custom template: a second Hero is ignored and layout limits are enforced", () => {
  const layout = customLayout();
  layout.sections[0].slots[0].components.push({ id: "hero-dup", componentKey: "hero", blockId: "hero1", enabled: true, settings: {} });
  assert.equal(nodeTypes(custom(layout)).filter((t) => t === "hero").length, 1);
  const big = customLayout();
  big.sections = Array.from({ length: 40 }, (_, i) => ({ id: `s${i}`, layout: "full_width", enabled: true, slots: [{ id: "a", components: [{ id: `d${i}`, componentKey: "divider", enabled: true, settings: {} }] }] }));
  assert.equal(custom(big).sections.length, 20);
});

/* ------------------------------------------------------- SEO ------------------------------------------------------- */
import { buildArticleMetadata } from "./blogSeo.mjs";

test("seo: uses published SEO fields, RIO canonical, Open Graph and featured image", () => {
  const meta = buildArticleMetadata(normalizeDetail(detail(), "sample-article"));
  assert.equal(meta.title, "SEO Title — Rio Children's Hospital");
  assert.equal(meta.description, "SEO description");
  assert.equal(meta.alternates.canonical, "/blog/sample-article", "CRM canonical_url (crm.example.com) is not used");
  assert.equal(meta.openGraph.type, "article");
  assert.equal(meta.openGraph.images[0].url, "https://cdn.example.com/hero.webp");
  assert.equal(meta.openGraph.publishedTime, "2026-02-03T10:00:00.000Z");
  assert.equal(meta.twitter.card, "summary_large_image");
});

test("seo: falls back to title/excerpt and omits images when absent", () => {
  const meta = buildArticleMetadata(normalizeDetail(detail({ featured_media: null }, { seo_title: null, seo_description: null }), "sample-article"));
  assert.equal(meta.title, "Sample Article — Rio Children's Hospital");
  assert.equal(meta.description, "Excerpt");
  assert.equal(meta.openGraph.images, undefined);
  assert.equal(meta.twitter.card, "summary");
});
