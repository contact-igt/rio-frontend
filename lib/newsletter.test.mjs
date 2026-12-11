import test from "node:test";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import { createRateLimiter, createSubscribeHandler, createVerifyHandler, isSameOrigin } from "./newsletterHandlers.mjs";
import { linkMatchesConfiguredTenant, subscribeToNewsletter, verifyNewsletterToken } from "./newsletterApi.mjs";
import { isValidEmail, isValidToken } from "./newsletterValidation.mjs";
import { buildArticleModel } from "./blogArticle.mjs";
import { normalizeDetail } from "./blogApi.mjs";
import { blocksDoc, customDoc, customLayout, detail } from "./blogFixtures.mjs";

const UUID = "fdd01724-d5cc-4c03-b072-ee1be39c0132";
const OTHER = "11111111-2222-4333-8444-555555555555";
const BASE = `https://api.example.com/api/v1/public/clients/${UUID}`;
const env = { BLOG_API_BASE_URL: BASE };
const TOKEN = "a".repeat(64);
const SUCCESS_MESSAGE = "Check your inbox to confirm your subscription.";
const api = (status, body = { success: true, message: SUCCESS_MESSAGE, data: { success: true } }) => async () => ({ ok: status < 300, status, json: async () => body });

/* ------------------------------------------------------ subscribe ------------------------------------------------------ */

test("subscribe: new subscription posts only the fixed tenant payload, uncached", async () => {
  let seen;
  const result = await subscribeToNewsletter({ email: " Parent@Example.com ", consent: true, source: "blog_sidebar", client_public_id: OTHER, status: "subscribed" }, { env, fetchImpl: async (url, init) => { seen = { url, init, body: JSON.parse(init.body) }; return api(200)(); } });
  assert.deepEqual(result, { ok: true });
  assert.equal(seen.url, `${BASE}/newsletter/subscribe`);
  assert.equal(seen.init.method, "POST");
  assert.equal(seen.init.cache, "no-store");
  assert.deepEqual(Object.keys(seen.body).sort(), ["consent", "consent_text", "consent_version", "email", "source"]);
  assert.equal(seen.body.email, "Parent@Example.com");
  assert.equal(seen.body.consent, true);
  assert.equal(seen.body.source, "blog_sidebar");
  assert.ok(!JSON.stringify(seen).includes(OTHER), "no visitor-supplied tenant reaches the backend");
});

test("subscribe: unknown placement names fall back to a whitelisted source", async () => {
  let body;
  await subscribeToNewsletter({ email: "a@b.co", consent: true, source: "<script>" }, { env, fetchImpl: async (_u, init) => { body = JSON.parse(init.body); return api(200)(); } });
  assert.equal(body.source, "blog_listing");
});

test("subscribe: invalid email and missing consent are rejected locally, without a request", async () => {
  let calls = 0;
  const fetchImpl = async () => { calls += 1; return api(200)(); };
  for (const email of ["", "nope", "a@b", "a b@c.de", "x".repeat(250) + "@a.bc", undefined, "a@b.co\n"]) {
    assert.deepEqual(await subscribeToNewsletter({ email, consent: true }, { env, fetchImpl }), { ok: false, kind: "invalid_email" }, String(email));
  }
  for (const consent of [false, undefined, "true", 1]) assert.deepEqual(await subscribeToNewsletter({ email: "a@b.co", consent }, { env, fetchImpl }), { ok: false, kind: "consent_required" });
  assert.equal(calls, 0);
});

test("subscribe: an existing subscriber gets the same outcome as a new one (nothing is revealed)", async () => {
  const same = await subscribeToNewsletter({ email: "existing@example.com", consent: true }, { env, fetchImpl: api(200) });
  const fresh = await subscribeToNewsletter({ email: "brand-new@example.com", consent: true }, { env, fetchImpl: api(200) });
  assert.deepEqual(same, fresh);
  assert.deepEqual(same, { ok: true });
});

test("subscribe: backend failures map to safe kinds", async () => {
  const cases = [[422, "invalid_email"], [429, "rate_limited"], [503, "unavailable"], [500, "unavailable"], [404, "unavailable"]];
  for (const [status, kind] of cases) assert.equal((await subscribeToNewsletter({ email: "a@b.co", consent: true }, { env, fetchImpl: api(status, { success: false, message: "x" }) })).kind, kind, String(status));
  assert.equal((await subscribeToNewsletter({ email: "a@b.co", consent: true }, { env, fetchImpl: async () => { throw new TypeError("down"); } })).kind, "unavailable");
  assert.equal((await subscribeToNewsletter({ email: "a@b.co", consent: true }, { env, fetchImpl: async () => { const e = new Error("t"); e.name = "TimeoutError"; throw e; } })).kind, "unavailable");
  assert.equal((await subscribeToNewsletter({ email: "a@b.co", consent: true }, { env: {}, fetchImpl: api(200) })).kind, "unavailable", "missing config");
});

/* ------------------------------------------------------- verify ------------------------------------------------------- */

test("verify: success posts only the token to the fixed tenant", async () => {
  let seen;
  const result = await verifyNewsletterToken(TOKEN, { env, fetchImpl: async (url, init) => { seen = { url, init, body: JSON.parse(init.body) }; return api(200, { success: true, message: "Thank you!", data: { success: true, email: "someone@example.com" } })(); } });
  assert.deepEqual(result, { ok: true }, "subscriber email from the backend is dropped");
  assert.equal(seen.url, `${BASE}/newsletter/verify`);
  assert.deepEqual(seen.body, { token: TOKEN });
  assert.equal(seen.init.cache, "no-store");
});

test("verify: malformed tokens never reach the backend; invalid/expired/used tokens report invalid", async () => {
  let calls = 0;
  for (const token of [undefined, "", "short", "g".repeat(64), `${TOKEN}0`, "../x"]) assert.deepEqual(await verifyNewsletterToken(token, { env, fetchImpl: async () => { calls += 1; return api(200)(); } }), { ok: false, kind: "invalid" });
  assert.equal(calls, 0);
  assert.deepEqual(await verifyNewsletterToken(TOKEN, { env, fetchImpl: api(404, { success: false, message: "Verification link is invalid or expired" }) }), { ok: false, kind: "invalid" });
});

test("verify: outage and rate limit are distinct from an invalid link", async () => {
  assert.equal((await verifyNewsletterToken(TOKEN, { env, fetchImpl: api(503, {}) })).kind, "unavailable");
  assert.equal((await verifyNewsletterToken(TOKEN, { env, fetchImpl: async () => { throw new TypeError("down"); } })).kind, "unavailable");
  assert.equal((await verifyNewsletterToken(TOKEN, { env, fetchImpl: api(429, {}) })).kind, "rate_limited");
});

test("cross-tenant: a link minted for another client is rejected; the link's id never selects the tenant", () => {
  assert.equal(linkMatchesConfiguredTenant(UUID, env), true);
  assert.equal(linkMatchesConfiguredTenant(UUID.toUpperCase(), env), true);
  assert.equal(linkMatchesConfiguredTenant(undefined, env), true, "older links without an id");
  assert.equal(linkMatchesConfiguredTenant(OTHER, env), false);
  assert.equal(linkMatchesConfiguredTenant("not-a-uuid", env), false);
  assert.equal(linkMatchesConfiguredTenant(UUID, {}), false, "unconfigured site accepts nothing");
});

/* ------------------------------------------------------- handlers ------------------------------------------------------- */

const post = (path, body, headers = {}) => new Request(`https://www.riochildrenshospital.com${path}`, { method: "POST", headers: { "content-type": "application/json", host: "www.riochildrenshospital.com", ...headers }, body: typeof body === "string" ? body : JSON.stringify(body) });
const freshLimiter = (limit = 100) => createRateLimiter({ limit, windowMs: 60_000 });

test("handler: successful subscription response is uncacheable, noindex and carries no subscriber data", async () => {
  const handler = createSubscribeHandler({ limiter: freshLimiter(), subscribe: async () => ({ ok: true }) });
  const response = await handler(post("/api/newsletter/subscribe", { email: "a@b.co", consent: true, source: "blog_listing" }));
  assert.equal(response.status, 200);
  assert.match(response.headers.get("cache-control"), /no-store/);
  assert.equal(response.headers.get("x-robots-tag"), "noindex, nofollow");
  assert.deepEqual(await response.json(), { ok: true });
});

test("handler: browser-supplied tenant fields are ignored; only email, consent and source are forwarded", async () => {
  let forwarded;
  const handler = createSubscribeHandler({ limiter: freshLimiter(), subscribe: async (input) => { forwarded = input; return { ok: true }; } });
  await handler(post("/api/newsletter/subscribe", { email: "a@b.co", consent: true, source: "blog_article", client_public_id: OTHER, clientPublicId: OTHER, baseUrl: "https://evil.example" }));
  assert.deepEqual(Object.keys(forwarded).sort(), ["consent", "email", "source"]);
});

test("handler: invalid email, missing consent, rate limit and outage return the right statuses", async () => {
  const real = createSubscribeHandler({ limiter: freshLimiter(), options: { env, fetchImpl: api(200) } });
  assert.equal((await real(post("/x", { email: "bad", consent: true }))).status, 422);
  assert.equal((await real(post("/x", { email: "a@b.co", consent: false }))).status, 422);
  const down = createSubscribeHandler({ limiter: freshLimiter(), options: { env, fetchImpl: async () => { throw new TypeError("down"); } } });
  const outage = await down(post("/x", { email: "a@b.co", consent: true }));
  assert.equal(outage.status, 503);
  assert.deepEqual(await outage.json(), { ok: false, kind: "unavailable" });
  const upstreamLimited = createSubscribeHandler({ limiter: freshLimiter(), options: { env, fetchImpl: api(429, {}) } });
  assert.equal((await upstreamLimited(post("/x", { email: "a@b.co", consent: true }))).status, 429, "backend rate limit is preserved");
});

test("handler: duplicate submissions are throttled per visitor and the honeypot is silent", async () => {
  let calls = 0;
  const handler = createSubscribeHandler({ limiter: freshLimiter(2), subscribe: async () => { calls += 1; return { ok: true }; } });
  const send = (extra = {}) => handler(post("/x", { email: "a@b.co", consent: true, ...extra }, { "x-forwarded-for": "203.0.113.9" }));
  assert.equal((await send()).status, 200);
  assert.equal((await send()).status, 200);
  const blocked = await send();
  assert.equal(blocked.status, 429);
  assert.equal(blocked.headers.get("retry-after"), "600");
  assert.equal(calls, 2);
  const other = createSubscribeHandler({ limiter: freshLimiter(), subscribe: async () => { calls += 1; return { ok: true }; } });
  assert.equal((await other(post("/x", { email: "a@b.co", consent: true, company: "bot" }))).status, 200);
  assert.equal(calls, 2, "honeypot never reaches the backend");
});

test("handler: cross-origin posts, oversized and malformed bodies are refused", async () => {
  const handler = createSubscribeHandler({ limiter: freshLimiter(), subscribe: async () => ({ ok: true }) });
  assert.equal((await handler(post("/x", { email: "a@b.co", consent: true }, { origin: "https://evil.example" }))).status, 403);
  assert.equal((await handler(post("/x", { email: "a@b.co", consent: true }, { origin: "https://www.riochildrenshospital.com" }))).status, 200);
  assert.equal((await handler(post("/x", "{not json"))).status, 400);
  assert.equal((await handler(post("/x", JSON.stringify({ email: "a@b.co", pad: "x".repeat(5000) })))).status, 400);
  assert.equal(isSameOrigin(new Request("https://a.test/x", { method: "POST", headers: { origin: "null" } })), false);
});

test("verify handler: success, invalid, outage; a repeated token is a fresh backend decision (used token => invalid)", async () => {
  const seen = [];
  let used = false;
  const verify = async (token) => { seen.push(token); if (used) return { ok: false, kind: "invalid" }; used = true; return { ok: true }; };
  const handler = createVerifyHandler({ limiter: freshLimiter(), verify });
  assert.deepEqual(await (await handler(post("/api/newsletter/verify", { token: TOKEN }))).json(), { ok: true });
  assert.deepEqual(await (await handler(post("/api/newsletter/verify", { token: TOKEN }))).json(), { ok: false, kind: "invalid" });
  assert.deepEqual(await (await handler(post("/api/newsletter/verify", { token: "bad" }))).json(), { ok: false, kind: "invalid" });
  assert.equal(seen.length, 2, "malformed token never reaches the backend");
  const down = createVerifyHandler({ limiter: freshLimiter(), options: { env, fetchImpl: async () => { throw new TypeError("down"); } } });
  const response = await down(post("/api/newsletter/verify", { token: TOKEN }));
  assert.equal(response.status, 503);
  assert.match(response.headers.get("cache-control"), /no-store/);
});

test("handlers do not log e-mail addresses or tokens", async () => {
  const logged = [];
  const originals = ["log", "info", "warn", "error", "debug"].map((name) => [name, console[name]]);
  for (const [name] of originals) console[name] = (...args) => logged.push(args.join(" "));
  try {
    await createSubscribeHandler({ limiter: freshLimiter(), options: { env, fetchImpl: async () => { throw new TypeError("down"); } } })(post("/x", { email: "secret.person@example.com", consent: true }));
    await createVerifyHandler({ limiter: freshLimiter(), options: { env, fetchImpl: api(404, {}) } })(post("/x", { token: TOKEN }));
  } finally {
    for (const [name, fn] of originals) console[name] = fn;
  }
  assert.deepEqual(logged, []);
});

test("validators", () => {
  assert.ok(isValidEmail("a@b.co") && !isValidEmail("a@b") && !isValidEmail("a@@b.co"));
  assert.ok(isValidToken(TOKEN) && !isValidToken("z".repeat(64)));
});

/* ------------------------------------------------------- placement ------------------------------------------------------- */

const modelFor = (version) => buildArticleModel(normalizeDetail(detail({}, version), "sample-article"));
const countNodes = (model, type) => model.sections.flatMap((s) => s.slots.flatMap((slot) => slot.nodes.filter((n) => n.type === type))).length;

test("placement: newsletter renders only where the published template defines it (T1 none, T2 sidebar, fallback none)", () => {
  assert.equal(modelFor({ template_key: "template_1", template_version: 1 }).newsletter, null);
  assert.equal(modelFor({ template_key: "template_1", template_version: 2, blocks_json: blocksDoc() }).newsletter, null);
  const t2 = modelFor({ template_key: "template_2", template_version: 1, blocks_json: blocksDoc() });
  assert.deepEqual([t2.newsletter.heading, t2.newsletter.buttonLabel, t2.newsletter.placeholder], ["News", "Join", "e"]);
  assert.equal(modelFor({ template_key: "template_9", template_version: 3 }).newsletter, null, "unknown template: none");
  assert.equal(modelFor({ template_key: "custom_template", template_version: 1, template_config_json: { schemaVersion: 9 }, blocks_json: customDoc() }).newsletter, null, "invalid custom layout: none");
  const off = blocksDoc(); off.sidebar.newsletter.enabled = false;
  assert.equal(modelFor({ template_key: "template_2", template_version: 1, blocks_json: off }).newsletter, null, "disabled");
  const hidden = blocksDoc(); hidden.sidebar.newsletter.hidden = true;
  assert.equal(modelFor({ template_key: "template_2", template_version: 1, blocks_json: hidden }).newsletter, null, "hidden");
  const absent = blocksDoc(); delete absent.sidebar.newsletter;
  assert.equal(modelFor({ template_key: "template_2", template_version: 1, blocks_json: absent }).newsletter, null, "absent");
  assert.equal(modelFor({ template_key: "template_2", template_version: 1, blocks_json: null }).newsletter, null, "missing blocks_json");
});

test("rendering: no unconditional NewsletterForm in the article renderers or listing page", () => {
  const read = (p) => readFileSync(new URL(p, import.meta.url), "utf8");
  const templates = read("../components/blog/article/Templates.jsx");
  assert.ok(!/source="blog_article"|source="blog_listing"/.test(templates));
  assert.equal((templates.match(/<NewsletterForm/g) || []).length, 2, "T2 sidebar (guarded) + custom newsletter_card only");
  assert.match(templates, /model\.newsletter \? <NewsletterForm/);
  assert.ok(!/NewsletterForm/.test(read("../components/blog/BlogListingPage.jsx")));
});

test("placement: custom template uses its own newsletter block, once, and none when the block is absent", () => {
  const withBlock = modelFor({ template_key: "custom_template", template_version: 1, template_config_json: customLayout(), blocks_json: customDoc() });
  
  assert.equal(countNodes(withBlock, "newsletter_card"), 1);
  const node = withBlock.sections.flatMap((s) => s.slots.flatMap((slot) => slot.nodes)).find((n) => n.type === "newsletter_card");
  assert.equal(node.heading, "News");

  const duplicated = customLayout();
  duplicated.sections[1].slots[1].components.push({ id: "nc2", componentKey: "newsletter_card", enabled: true, settings: { heading: "Second" } });
  assert.equal(countNodes(modelFor({ template_key: "custom_template", template_version: 1, template_config_json: duplicated, blocks_json: customDoc() }), "newsletter_card"), 1, "duplicate placements collapse to one");

  const without = customLayout();
  without.sections[1].slots[1].components = without.sections[1].slots[1].components.filter((c) => c.componentKey !== "newsletter_card");
  const model = modelFor({ template_key: "custom_template", template_version: 1, template_config_json: without, blocks_json: customDoc() });
  assert.equal(countNodes(model, "newsletter_card"), 0, "block visibility configuration is respected");

  const disabled = customLayout();
  disabled.sections[1].slots[1].components.find((c) => c.componentKey === "newsletter_card").enabled = false;
  assert.equal(countNodes(modelFor({ template_key: "custom_template", template_version: 1, template_config_json: disabled, blocks_json: customDoc() }), "newsletter_card"), 0);
});
