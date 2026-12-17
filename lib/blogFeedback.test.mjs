import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createFeedbackHandler, createFeedbackSummaryHandler } from "./blogFeedbackHandlers.mjs";
import { fetchFeedbackSummary, normalizeSummary, readSetCookieVisitorId, readVisitorId, submitBlogFeedback } from "./blogFeedback.mjs";
import { createRateLimiter } from "./newsletterHandlers.mjs";
import { buildArticleModel } from "./blogArticle.mjs";
import { normalizeDetail } from "./blogApi.mjs";
import { blocksDoc, customDoc, customLayout, detail } from "./blogFixtures.mjs";

const UUID = "fdd01724-d5cc-4c03-b072-ee1be39c0132";
const OTHER = "11111111-2222-4333-8444-555555555555";
const BASE = `https://api.example.com/api/v1/public/clients/${UUID}`;
const env = { BLOG_API_BASE_URL: BASE };
const V1 = "a".repeat(64), V2 = "b".repeat(64);
const SITE = "https://www.example.com";

/** In-memory CRM double that mimics the real controller: cookie => identity, findOrCreate+update per (version, visitor), 404 unpublished. */
function crm({ published = new Set(["good-post"]), disabled = new Set(), status } = {}) {
  const votes = new Map(); // `${slug}|${visitor}` -> response
  const seen = [];
  let minted = 0;
  const fetchImpl = async (url, init) => {
    seen.push({ url, init });
    if (status) return { ok: false, status, headers: new Headers(), json: async () => ({}) };
    const u = new URL(url);
    const m = u.pathname.match(/\/blogs\/([^/]+)\/(feedback|feedback-summary)$/);
    const slug = m?.[1];
    if (!u.pathname.startsWith(`/api/v1/public/clients/${UUID}/`) || !published.has(slug)) return { ok: false, status: 404, headers: new Headers(), json: async () => ({}) };
    if (m[2] === "feedback-summary") {
      const mine = [...votes].filter(([k]) => k.startsWith(slug + "|")).map(([, v]) => v);
      return { ok: true, status: 200, headers: new Headers(), json: async () => ({ success: true, data: { yes_count: mine.filter((v) => v === "yes").length, no_count: mine.filter((v) => v === "no").length, total_count: mine.length, helpful_percentage: 0 } }) };
    }
    if (disabled.has(slug)) return { ok: false, status: 403, headers: new Headers(), json: async () => ({}) };
    const { response } = JSON.parse(init.body);
    const cookie = /feedback_visitor_id=([0-9a-f]{64})/.exec(init.headers.Cookie ?? "")?.[1];
    const id = cookie ?? String(++minted).padStart(64, "c");
    votes.set(`${slug}|${id}`, response);
    const headers = new Headers(); headers.append("set-cookie", `feedback_visitor_id=${id}; Max-Age=31536000; Path=/; HttpOnly; Secure; SameSite=None`);
    return { ok: true, status: 200, headers, json: async () => ({ success: true, message: "Feedback submitted", data: { response, message: "Thank you" } }) };
  };
  return { fetchImpl, votes, seen };
}
const post = (handler, slug, body, { cookie, origin, headers = {} } = {}) => handler(new Request(`${SITE}/api/blog/${slug}/feedback`, { method: "POST", headers: { "content-type": "application/json", host: "www.example.com", ...(cookie ? { cookie } : {}), ...(origin ? { origin } : {}), ...headers }, body: typeof body === "string" ? body : JSON.stringify(body) }), { params: { slug } });
const mk = (c, extra = {}) => createFeedbackHandler({ options: { env, fetchImpl: c.fetchImpl }, limiter: () => true, anonLimiter: () => true, ...extra });
const setCookieId = (res) => /feedback_visitor_id=([0-9a-f]{64})/.exec(res.headers.get("set-cookie") ?? "")?.[1];

/* -------------------------------------------- cookie helpers -------------------------------------------- */

test("cookie parsing: only a well-formed visitor id is accepted; Set-Cookie parsing handles attributes", () => {
  assert.equal(readVisitorId(`x=1; feedback_visitor_id=${V1}; y=2`), V1);
  for (const bad of ["", undefined, "feedback_visitor_id=short", `feedback_visitor_id=${"g".repeat(64)}`, `feedback_visitor_id=${V1}0`, "other=" + V1]) assert.equal(readVisitorId(bad), undefined, String(bad));
  const h = new Headers(); h.append("set-cookie", "a=b; Path=/"); h.append("set-cookie", `feedback_visitor_id=${V2}; HttpOnly; Secure`);
  assert.equal(readSetCookieVisitorId(h), V2);
  assert.equal(readSetCookieVisitorId(new Headers()), undefined);
  const bad = new Headers(); bad.append("set-cookie", "feedback_visitor_id=nope; Path=/");
  assert.equal(readSetCookieVisitorId(bad), undefined);
});

/* -------------------------------------------- submissions -------------------------------------------- */

test("yes and no submit to the configured tenant only, with only {response}; a new visitor gets an HttpOnly cookie", async () => {
  const c = crm();
  for (const response of ["yes", "no"]) {
    const res = await post(mk(c), "good-post", { response, client_public_id: OTHER, clientPublicId: OTHER, slug: "other-post", visitor_id: V2 });
    assert.equal(res.status, 200);
    assert.deepEqual(await res.json(), { ok: true, response });
    const cookie = res.headers.get("set-cookie");
    assert.match(cookie, /^feedback_visitor_id=[0-9a-f]{64}; Path=\/; Max-Age=31536000; HttpOnly; SameSite=Lax/);
  }
  for (const { url, init } of c.seen) {
    assert.equal(url, `${BASE}/blogs/good-post/feedback`);
    assert.deepEqual(JSON.parse(init.body).response === "yes" || JSON.parse(init.body).response === "no", true);
    assert.deepEqual(Object.keys(JSON.parse(init.body)), ["response"]);
    assert.equal(init.cache, "no-store");
    assert.ok(!JSON.stringify(init).includes(OTHER) && !JSON.stringify(init).includes(V2), "no visitor-supplied tenant/identity reaches the CRM");
    assert.ok(!Object.keys(init.headers).some((k) => /forwarded|x-real-ip/i.test(k)), "visitor IP headers are not forwarded");
  }
});

test("responses are private, uncacheable and vary on Cookie; Secure is added over https", async () => {
  const res = await post(mk(crm()), "good-post", { response: "yes" }, { headers: { "x-forwarded-proto": "https" } });
  assert.match(res.headers.get("cache-control"), /private, no-store/);
  assert.equal(res.headers.get("vary"), "Cookie");
  assert.match(res.headers.get("set-cookie"), /; Secure$/);
  assert.equal(res.headers.get("referrer-policy"), "no-referrer");
});

test("repeat visit / duplicate vote: the visitor's own cookie is forwarded, the same identity is reused and the CRM keeps one record", async () => {
  const c = crm();
  const first = await post(mk(c), "good-post", { response: "yes" });
  const id = setCookieId(first);
  const again = await post(mk(c), "good-post", { response: "yes" }, { cookie: `feedback_visitor_id=${id}` });
  const changed = await post(mk(c), "good-post", { response: "no" }, { cookie: `feedback_visitor_id=${id}` });
  assert.equal(setCookieId(again), id);
  assert.equal(setCookieId(changed), id);
  assert.equal(c.votes.size, 1, "three submissions by one visitor => one stored vote");
  assert.equal(c.votes.get(`good-post|${id}`), "no");
  assert.equal(c.seen[1].init.headers.Cookie, `feedback_visitor_id=${id}`);
});

test("independent visitors never share an identity, and one cannot overwrite another's vote", async () => {
  const c = crm();
  const a = setCookieId(await post(mk(c), "good-post", { response: "yes" }));
  const b = setCookieId(await post(mk(c), "good-post", { response: "no" }));
  assert.notEqual(a, b);
  assert.equal(c.votes.size, 2);
  // Visitor B submitting again with B's cookie touches only B's record; A's stays "yes".
  await post(mk(c), "good-post", { response: "yes" }, { cookie: `feedback_visitor_id=${b}` });
  assert.equal(c.votes.get(`good-post|${a}`), "yes");
  assert.equal(c.votes.get(`good-post|${b}`), "yes");
  // Concurrent requests keep identities apart (no module-level state).
  const [r1, r2, r3] = await Promise.all([post(mk(c), "good-post", { response: "no" }, { cookie: `feedback_visitor_id=${a}` }), post(mk(c), "good-post", { response: "no" }, { cookie: `feedback_visitor_id=${b}` }), post(mk(c), "good-post", { response: "yes" })]);
  assert.equal(setCookieId(r1), a); assert.equal(setCookieId(r2), b);
  assert.ok(![a, b].includes(setCookieId(r3)));
  assert.equal(c.seen.filter((s) => s.init.headers.Cookie?.includes(b)).length, 2, "B's cookie was only sent on B's own requests");
});

test("a malformed or forged cookie value is never forwarded", async () => {
  const c = crm();
  await post(mk(c), "good-post", { response: "yes" }, { cookie: "feedback_visitor_id=../../evil; sid=secret" });
  assert.equal(c.seen[0].init.headers.Cookie, undefined);
  assert.ok(!JSON.stringify(c.seen[0].init).includes("secret"), "unrelated cookies (sessions) are not forwarded");
});

/* -------------------------------------------- rejection paths -------------------------------------------- */

test("missing, unpublished, invalid-slug and other-tenant articles are rejected; no cookie is set", async () => {
  const c = crm();
  for (const slug of ["missing-post", "draft-post"]) {
    const res = await post(mk(c), slug, { response: "yes" });
    assert.equal(res.status, 404); assert.deepEqual(await res.json(), { ok: false, kind: "not_found" }); assert.equal(res.headers.get("set-cookie"), null);
  }
  const before = c.seen.length;
  for (const slug of ["../x", "a b", "UP%2F", "x".repeat(300), "a/b"]) assert.equal((await post(mk(c), slug, { response: "yes" })).status, 404, slug);
  assert.equal(c.seen.length, before, "invalid slugs never reach the CRM");
  // Another tenant's article is simply not in this tenant's scope: the CRM answers 404 for the configured tenant.
  const other = crm({ published: new Set(["other-tenant-post"]) });
  const own = crm({ published: new Set() });
  assert.equal((await post(mk(own), "other-tenant-post", { response: "yes" })).status, 404);
  assert.ok(other.votes.size === 0);
  assert.ok(c.seen.every((s) => s.url.startsWith(`${BASE}/`)), "tenant is only ever the configured one");
});

test("bad bodies and foreign origins never reach the CRM", async () => {
  const c = crm();
  for (const body of [{ response: "maybe" }, { response: 1 }, {}, "nope", "[1]", "x".repeat(2000)]) assert.equal((await post(mk(c), "good-post", body)).status, 422, String(body).slice(0, 20));
  assert.equal((await post(mk(c), "good-post", { response: "yes" }, { origin: "https://evil.example" })).status, 403);
  assert.equal((await post(mk(c), "good-post", { response: "yes" }, { origin: SITE })).status, 200);
  assert.equal(c.seen.length, 1);
});

test("feedback disabled => 403; outage => 503; backend rate limit => 429; config missing => 503", async () => {
  assert.equal((await post(mk(crm({ disabled: new Set(["good-post"]) })), "good-post", { response: "yes" })).status, 403);
  assert.equal((await post(mk(crm({ status: 503 })), "good-post", { response: "yes" })).status, 503);
  assert.equal((await post(mk(crm({ status: 429 })), "good-post", { response: "yes" })).status, 429);
  const down = await post(createFeedbackHandler({ options: { env, fetchImpl: async () => { throw new Error("ECONNREFUSED"); } }, limiter: () => true, anonLimiter: () => true }), "good-post", { response: "yes" });
  assert.deepEqual(await down.json(), { ok: false, kind: "unavailable" });
  assert.equal((await post(createFeedbackHandler({ options: { env: {}, fetchImpl: crm().fetchImpl }, limiter: () => true, anonLimiter: () => true }), "good-post", { response: "yes" })).status, 503);
});

test("local limiter: per-visitor bucket by cookie id; XFF is ignored; limited requests never hit the CRM", async () => {
  const c = crm();
  const handler = createFeedbackHandler({ options: { env, fetchImpl: c.fetchImpl }, limiter: createRateLimiter({ limit: 1, windowMs: 60000 }), anonLimiter: () => true });
  assert.equal((await post(handler, "good-post", { response: "yes" }, { cookie: `feedback_visitor_id=${V1}`, headers: { "x-forwarded-for": "1.1.1.1" } })).status, 200);
  const limited = await post(handler, "good-post", { response: "no" }, { cookie: `feedback_visitor_id=${V1}`, headers: { "x-forwarded-for": "9.9.9.9" } });
  assert.equal(limited.status, 429); assert.equal(limited.headers.get("retry-after"), "600");
  assert.equal((await post(handler, "good-post", { response: "yes" }, { cookie: `feedback_visitor_id=${V2}` })).status, 200);
  assert.equal(c.seen.length, 2);
});

test("neither tokens/cookies nor user agents are logged", async () => {
  const logged = []; const orig = { ...console };
  for (const k of ["log", "error", "warn", "info"]) console[k] = (...a) => logged.push(a.join(" "));
  try { await post(mk(crm()), "good-post", { response: "yes" }, { cookie: `feedback_visitor_id=${V1}`, headers: { "user-agent": "UA-SECRET" } }); await post(mk(crm({ status: 503 })), "good-post", { response: "yes" }, { cookie: `feedback_visitor_id=${V1}` }); } finally { Object.assign(console, orig); }
  assert.ok(!logged.join("\n").includes(V1) && !logged.join("\n").includes("UA-SECRET"));
});

/* -------------------------------------------- summary -------------------------------------------- */

test("summary: GET /blogs/{slug}/feedback-summary is normalised; missing/unpublished => 404; outage => 503; no cookie involved", async () => {
  const c = crm();
  await post(mk(c), "good-post", { response: "yes" }); await post(mk(c), "good-post", { response: "yes" }); await post(mk(c), "good-post", { response: "no" });
  const handler = createFeedbackSummaryHandler({ options: { env, fetchImpl: c.fetchImpl }, limiter: () => true });
  const res = await handler(new Request(`${SITE}/api/blog/good-post/feedback-summary`, { headers: { cookie: `feedback_visitor_id=${V1}` } }), { params: { slug: "good-post" } });
  assert.deepEqual(await res.json(), { ok: true, summary: { yes: 2, no: 1, total: 3, helpfulPercentage: 67 } });
  assert.match(res.headers.get("cache-control"), /no-store/);
  const summaryCall = c.seen.at(-1);
  assert.equal(summaryCall.url, `${BASE}/blogs/good-post/feedback-summary`); assert.equal(summaryCall.init.method, "GET"); assert.equal(summaryCall.init.headers.Cookie, undefined);
  assert.equal((await handler(new Request(`${SITE}/x`), { params: { slug: "missing-post" } })).status, 404);
  assert.equal((await handler(new Request(`${SITE}/x`), { params: { slug: "../x" } })).status, 404);
  assert.equal((await createFeedbackSummaryHandler({ options: { env, fetchImpl: crm({ status: 500 }).fetchImpl }, limiter: () => true })(new Request(`${SITE}/x`), { params: { slug: "good-post" } })).status, 503);
  assert.deepEqual(normalizeSummary({ yes_count: "x", no_count: -4 }), { yes: 0, no: 0, total: 0, helpfulPercentage: 0 });
  assert.equal((await fetchFeedbackSummary("good-post", { env: {}, fetchImpl: c.fetchImpl })).kind, "unavailable");
});

/* -------------------------------------------- templates / placement -------------------------------------------- */

const model = (extra, overrides = {}) => buildArticleModel(normalizeDetail(detail({ slug: "good-post", title: "T" }, extra), "good-post"));
const countNodes = (m, type) => m.sections.flatMap((s) => s.slots.flatMap((sl) => sl.nodes)).filter((n) => n.type === type);

test("template 1 v2 and template 2 honour blocks.feedback (prompt, disabled, hidden, absent)", () => {
  for (const [key, version, kind] of [["template_1", 2, "template_1_v2"], ["template_2", 1, "template_2"]]) {
    const on = model({ template_key: key, template_version: version, blocks_json: blocksDoc() });
    assert.equal(on.kind, kind); assert.equal(on.slug, "good-post"); assert.deepEqual(on.blocks.feedback, { prompt: "Helpful?", showPrompt: true });
    const off = blocksDoc(); off.blocks.feedback = { enabled: false, prompt: "x" };
    assert.equal(model({ template_key: key, template_version: version, blocks_json: off }).blocks.feedback, null);
    const missing = blocksDoc(); delete missing.blocks.feedback;
    assert.equal(model({ template_key: key, template_version: version, blocks_json: missing }).blocks.feedback, null, "absent block => not rendered");
    const bare = blocksDoc(); bare.blocks.feedback = { enabled: true, prompt: "" };
    assert.equal(model({ template_key: key, template_version: version, blocks_json: bare }).blocks.feedback.prompt, "Was this article helpful?");
    const implicit = blocksDoc(); implicit.blocks.feedback = { prompt: "x" };
    assert.equal(model({ template_key: key, template_version: version, blocks_json: implicit }).blocks.feedback, null, "feedback is opt-in: enabled must be true");
    const hidden = blocksDoc(); hidden.blocks.feedback = { enabled: true, hidden: true };
    assert.equal(model({ template_key: key, template_version: version, blocks_json: hidden }).blocks.feedback, null);
  }
});

test("template 1 v1 / fallback render no feedback widget", () => {
  assert.equal(model({ template_key: "template_1", template_version: 1, blocks_json: blocksDoc() }).blocks, undefined);
  assert.equal(model({ template_key: "mystery", template_version: 9, blocks_json: blocksDoc() }).kind, "plain");
});

test("custom template: placement follows the layout, disabled instances vanish, and duplicates collapse to the first", () => {
  const m = model({ template_key: "custom_template", template_version: 1, template_config_json: customLayout(), blocks_json: customDoc() });
  assert.equal(m.kind, "custom");
  assert.equal(countNodes(m, "feedback").length, 1);
  assert.equal(m.slug, "good-post");
  const layout = customLayout();
  layout.sections.push({ id: "extra", layout: "one_column", enabled: true, slots: [{ id: "s", components: [{ id: "fb2", componentKey: "feedback", blockId: "fb1", enabled: true, settings: { showPrompt: false } }] }] });
  const dup = model({ template_key: "custom_template", template_version: 1, template_config_json: layout, blocks_json: customDoc() });
  assert.equal(countNodes(dup, "feedback").length, 1, "never two widgets on one page");
  const doc = customDoc(); doc.custom_instances.fb1.enabled = false;
  assert.equal(countNodes(model({ template_key: "custom_template", template_version: 1, template_config_json: customLayout(), blocks_json: doc }), "feedback").length, 0);
  const quiet = customLayout();
  for (const s of quiet.sections) for (const sl of s.slots) for (const comp of sl.components) if (comp.componentKey === "feedback") comp.settings = { showPrompt: false };
  assert.equal(countNodes(model({ template_key: "custom_template", template_version: 1, template_config_json: quiet, blocks_json: customDoc() }), "feedback")[0].showPrompt, false);
});

test("wiring: widget used once per template renderer, pages hold no secrets, client never sends a tenant", () => {
  const templates = readFileSync(new URL("../components/blog/article/Templates.jsx", import.meta.url), "utf8");
  assert.equal((templates.match(/<FeedbackWidget/g) || []).length, 3); // T1 v2, T2, custom node (mutually exclusive renderers)
  const widget = readFileSync(new URL("../components/blog/article/FeedbackWidget.jsx", import.meta.url), "utf8");
  assert.ok(!/client_public_id|clientPublicId|BLOG_API|document\.cookie/.test(widget));
  assert.match(widget, /busy\.current/);
  assert.match(widget, /credentials: "same-origin"/);
});

/* ----------------------------------- newsletter × feedback combinations (published template is the only source) ----------------------------------- */

test("combinations: newsletter/feedback visibility follows the published template for T1 v2, T2 and custom", () => {
  const t2 = (nl, fb) => { const d = blocksDoc(); if (nl === "off") d.sidebar.newsletter.enabled = false; if (nl === "absent") delete d.sidebar.newsletter; if (fb === "off") d.blocks.feedback.enabled = false; if (fb === "absent") delete d.blocks.feedback; return model({ template_key: "template_2", template_version: 1, blocks_json: d }); };
  for (const [nl, fb] of [["on", "on"], ["on", "off"], ["off", "on"], ["off", "off"], ["absent", "absent"]]) {
    const m = t2(nl, fb);
    assert.equal(Boolean(m.newsletter), nl === "on", `T2 newsletter ${nl}`);
    assert.equal(Boolean(m.blocks.feedback), fb === "on", `T2 feedback ${fb}`);
  }
  for (const fb of ["on", "off", "absent"]) {
    const d = blocksDoc(); if (fb === "off") d.blocks.feedback.enabled = false; if (fb === "absent") delete d.blocks.feedback;
    const m = model({ template_key: "template_1", template_version: 2, blocks_json: d });
    assert.equal(Boolean(m.blocks.feedback), fb === "on", `T1 v2 feedback ${fb}`);
    assert.equal(m.newsletter, null, "T1 v2 defines no newsletter");
  }
  // custom: only the components the layout places (and enables) render; position follows the layout order.
  const flat = (m) => m.sections.flatMap((s) => s.slots.flatMap((sl) => sl.nodes.map((n) => n.type)));
  const base = model({ template_key: "custom_template", template_version: 1, template_config_json: customLayout(), blocks_json: customDoc() });
  assert.ok(flat(base).includes("feedback") && flat(base).includes("newsletter_card"));
  const strip = (keys, disable) => { const l = customLayout(); for (const s of l.sections) for (const sl of s.slots) { if (disable) sl.components.filter((c) => keys.includes(c.componentKey)).forEach((c) => { c.enabled = false; }); else sl.components = sl.components.filter((c) => !keys.includes(c.componentKey)); } return model({ template_key: "custom_template", template_version: 1, template_config_json: l, blocks_json: customDoc() }); };
  const onlyNl = flat(strip(["feedback"]));  assert.ok(onlyNl.includes("newsletter_card") && !onlyNl.includes("feedback"));
  const onlyFb = flat(strip(["newsletter_card"])); assert.ok(onlyFb.includes("feedback") && !onlyFb.includes("newsletter_card"));
  const none = flat(strip(["feedback", "newsletter_card"])); assert.ok(!none.includes("feedback") && !none.includes("newsletter_card"));
  const off = flat(strip(["feedback", "newsletter_card"], true)); assert.ok(!off.includes("feedback") && !off.includes("newsletter_card"), "present but disabled");
  const badLayout = model({ template_key: "custom_template", template_version: 1, template_config_json: { schemaVersion: 9 }, blocks_json: customDoc() });
  assert.equal(badLayout.kind, "plain"); assert.equal(badLayout.newsletter, null);
});

test("no feedback request unless rendered: the summary is never auto-enabled and renderers mount the widget only from the model", () => {
  const templates = readFileSync(new URL("../components/blog/article/Templates.jsx", import.meta.url), "utf8");
  assert.ok(!/showSummary/.test(templates), "no renderer opts into the summary fetch");
  assert.equal((templates.match(/blocks\.feedback \? <FeedbackWidget/g) || []).length, 2);
  assert.match(templates, /case "feedback": return <FeedbackWidget/);
});
