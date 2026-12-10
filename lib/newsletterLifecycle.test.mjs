import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRateLimiter, createResubscribeHandler, createUnsubscribeHandler } from "./newsletterHandlers.mjs";
import { confirmNewsletterResubscription, linkMatchesConfiguredTenant, unsubscribeFromNewsletter } from "./newsletterApi.mjs";
import { isValidToken, isValidUnsubscribeToken } from "./newsletterValidation.mjs";

const UUID = "fdd01724-d5cc-4c03-b072-ee1be39c0132";
const OTHER = "11111111-2222-4333-8444-555555555555";
const BASE = `https://api.example.com/api/v1/public/clients/${UUID}`;
const env = { BLOG_API_BASE_URL: BASE };
const UNSUB = "v2.12.345.abcdefghijklmnopqrstuvwxyz_-0123456789ABCDEFG";
const HEX = "b".repeat(64);
const reply = (status, body = { success: true, message: "ok", data: {} }) => async () => ({ ok: status < 300, status, json: async () => body });
const req = (body, headers = {}) => new Request("https://www.example.com/api/newsletter/x", { method: "POST", headers: { "content-type": "application/json", host: "www.example.com", ...headers }, body: typeof body === "string" ? body : JSON.stringify(body) });

/* ---------------------------------------------- token shapes ---------------------------------------------- */

test("validators: unsubscribe accepts only the signed v2 shape; resubscribe only 64-hex; neither accepts the other's", () => {
  assert.ok(isValidUnsubscribeToken(UNSUB));
  for (const bad of ["", HEX, "v1.1.2.abcdefghijklmnop", "v2.a.2.abcdefghijklmnop", "v2.1.2.short", "v2.1.2.abc def ghijklmnopq", `${UNSUB}\n`, undefined, null, 5, "v2.1.2." + "a".repeat(200)]) assert.equal(isValidUnsubscribeToken(bad), false, String(bad));
  assert.ok(isValidToken(HEX));
  assert.equal(isValidToken(UNSUB), false);
});

/* ---------------------------------------------- unsubscribe API ---------------------------------------------- */

test("unsubscribe: posts only {token} to the configured tenant, uncached; success returns no subscriber data", async () => {
  let seen;
  const result = await unsubscribeFromNewsletter(UNSUB, { env, fetchImpl: async (url, init) => { seen = { url, init, body: JSON.parse(init.body) }; return reply(200, { success: true, message: "ok", data: { email: "leak@example.com" } })(); } });
  assert.deepEqual(result, { ok: true });
  assert.equal(seen.url, `${BASE}/newsletter/unsubscribe`);
  assert.equal(seen.init.method, "POST");
  assert.equal(seen.init.cache, "no-store");
  assert.deepEqual(seen.body, { token: UNSUB });
});

test("unsubscribe: repeating after success is idempotent (backend 200 again => success, 'already unsubscribed')", async () => {
  const fetchImpl = reply(200);
  assert.deepEqual(await unsubscribeFromNewsletter(UNSUB, { env, fetchImpl }), { ok: true });
  assert.deepEqual(await unsubscribeFromNewsletter(UNSUB, { env, fetchImpl }), { ok: true });
});

test("unsubscribe: malformed tokens never reach the backend; 404/422 => invalid; 429; 5xx and network errors => unavailable", async () => {
  let calls = 0;
  const count = async () => { calls += 1; return reply(200)(); };
  for (const t of [HEX, "", undefined, "v2.x.y.z"]) assert.deepEqual(await unsubscribeFromNewsletter(t, { env, fetchImpl: count }), { ok: false, kind: "invalid" });
  assert.equal(calls, 0);
  assert.equal((await unsubscribeFromNewsletter(UNSUB, { env, fetchImpl: reply(404) })).kind, "invalid"); // tampered or other-tenant token
  assert.equal((await unsubscribeFromNewsletter(UNSUB, { env, fetchImpl: reply(422) })).kind, "invalid");
  assert.equal((await unsubscribeFromNewsletter(UNSUB, { env, fetchImpl: reply(429) })).kind, "rate_limited");
  assert.equal((await unsubscribeFromNewsletter(UNSUB, { env, fetchImpl: reply(503) })).kind, "unavailable");
  assert.equal((await unsubscribeFromNewsletter(UNSUB, { env, fetchImpl: async () => { throw new Error("ECONNREFUSED"); } })).kind, "unavailable");
  assert.equal((await unsubscribeFromNewsletter(UNSUB, { env: {}, fetchImpl: count })).kind, "unavailable"); // not configured
  assert.equal(calls, 0);
});

/* ---------------------------------------------- resubscribe API ---------------------------------------------- */

test("resubscribe: posts only {token} to /newsletter/resubscribe/confirm and drops the returned address", async () => {
  let seen;
  const result = await confirmNewsletterResubscription(HEX, { env, fetchImpl: async (url, init) => { seen = { url, init, body: JSON.parse(init.body) }; return reply(200, { success: true, message: "ok", data: { email: "leak@example.com" } })(); } });
  assert.deepEqual(result, { ok: true });
  assert.equal(seen.url, `${BASE}/newsletter/resubscribe/confirm`);
  assert.equal(seen.init.cache, "no-store");
  assert.deepEqual(seen.body, { token: HEX });
  assert.ok(!JSON.stringify(result).includes("leak@"));
});

test("resubscribe: invalid, expired and previously-consumed tokens are one backend 404 => one 'invalid' outcome; reuse is rejected", async () => {
  const used = new Set();
  const fetchImpl = async (_u, init) => { const { token } = JSON.parse(init.body); if (used.has(token)) return reply(404)(); used.add(token); return reply(200)(); };
  assert.deepEqual(await confirmNewsletterResubscription(HEX, { env, fetchImpl }), { ok: true });
  assert.deepEqual(await confirmNewsletterResubscription(HEX, { env, fetchImpl }), { ok: false, kind: "invalid", });
  assert.equal((await confirmNewsletterResubscription(HEX, { env, fetchImpl: reply(404) })).kind, "invalid");
  assert.equal((await confirmNewsletterResubscription(UNSUB, { env, fetchImpl })).kind, "invalid"); // wrong token family, no request
  assert.equal((await confirmNewsletterResubscription(HEX, { env, fetchImpl: reply(502) })).kind, "unavailable");
  assert.equal((await confirmNewsletterResubscription(HEX, { env, fetchImpl: reply(429) })).kind, "rate_limited");
});

/* ---------------------------------------------- tenant isolation ---------------------------------------------- */

test("cross-tenant: a link for another client is rejected before any request; the visitor never selects the tenant", async () => {
  assert.equal(linkMatchesConfiguredTenant(OTHER, env), false);
  assert.equal(linkMatchesConfiguredTenant(UUID, env), true);
  assert.equal(linkMatchesConfiguredTenant("../../x", env), false);
  const urls = [];
  const fetchImpl = async (url) => { urls.push(url); return reply(200)(); };
  const unsub = createUnsubscribeHandler({ options: { env, fetchImpl }, limiter: () => true });
  const resub = createResubscribeHandler({ options: { env, fetchImpl }, limiter: () => true });
  await unsub(req({ token: UNSUB, client_public_id: OTHER, clientPublicId: OTHER, base_url: "https://evil.example" }));
  await resub(req({ token: HEX, client_public_id: OTHER, baseUrl: "https://evil.example" }));
  assert.equal(urls.length, 2);
  for (const url of urls) { assert.ok(url.startsWith(BASE + "/"), url); assert.ok(!url.includes(OTHER) && !url.includes("evil")); }
});

test("cross-tenant: a token the CRM rejects for this tenant (404) surfaces as invalid, never as success", async () => {
  const res = await createUnsubscribeHandler({ options: { env, fetchImpl: reply(404) }, limiter: () => true })(req({ token: UNSUB }));
  assert.deepEqual(await res.json(), { ok: false, kind: "invalid" });
});

/* ---------------------------------------------- handlers ---------------------------------------------- */

test("handlers: headers are no-store / noindex / no-referrer; foreign origin => 403; bad body => no backend call", async () => {
  let calls = 0;
  const fetchImpl = async () => { calls += 1; return reply(200)(); };
  const h = createUnsubscribeHandler({ options: { env, fetchImpl }, limiter: () => true });
  const ok = await h(req({ token: UNSUB }, { origin: "https://www.example.com" }));
  assert.equal(ok.status, 200);
  assert.deepEqual(await ok.json(), { ok: true });
  assert.match(ok.headers.get("cache-control"), /no-store/);
  assert.match(ok.headers.get("x-robots-tag"), /noindex/);
  assert.equal(ok.headers.get("referrer-policy"), "no-referrer");
  calls = 0;
  assert.equal((await h(req({ token: UNSUB }, { origin: "https://evil.example" }))).status, 403);
  assert.deepEqual(await (await h(req("not json"))).json(), { ok: false, kind: "invalid" });
  assert.deepEqual(await (await h(req({ token: HEX }))).json(), { ok: false, kind: "invalid" });
  assert.deepEqual(await (await h(req({ token: ["x"] }))).json(), { ok: false, kind: "invalid" });
  assert.deepEqual(await (await h(req("x".repeat(5000)))).json(), { ok: false, kind: "invalid" });
  assert.equal(calls, 0);
});

test("handlers: backend outage => 503 unavailable; backend rate limit => 429; local limiter => 429 without a backend call", async () => {
  const mk = (fetchImpl, limiter = () => true) => createResubscribeHandler({ options: { env, fetchImpl }, limiter });
  const down = await mk(async () => { throw new Error("down"); })(req({ token: HEX }));
  assert.equal(down.status, 503);
  assert.deepEqual(await down.json(), { ok: false, kind: "unavailable" });
  assert.equal((await mk(reply(429))(req({ token: HEX }))).status, 429);
  let calls = 0;
  const limited = await mk(async () => { calls += 1; return reply(200)(); }, createRateLimiter({ limit: 1, windowMs: 1000 }))(req({ token: HEX }, { "x-forwarded-for": "9.9.9.9" }));
  assert.equal(limited.status, 200);
  const second = await mk(async () => { calls += 1; return reply(200)(); }, () => false)(req({ token: HEX }));
  assert.equal(second.status, 429);
  assert.equal(second.headers.get("retry-after"), "600");
  assert.equal(calls, 1);
});

test("handlers: tokens and e-mail addresses are never written to the console", async () => {
  const logged = [];
  const orig = { log: console.log, error: console.error, warn: console.warn, info: console.info };
  for (const k of Object.keys(orig)) console[k] = (...a) => logged.push(a.join(" "));
  try {
    for (const status of [200, 404, 429, 500]) {
      await createUnsubscribeHandler({ options: { env, fetchImpl: reply(status, { success: true, data: { email: "leak@example.com" } }) }, limiter: () => true })(req({ token: UNSUB }));
      await createResubscribeHandler({ options: { env, fetchImpl: reply(status, { success: true, data: { email: "leak@example.com" } }) }, limiter: () => true })(req({ token: HEX }));
    }
    await createResubscribeHandler({ options: { env, fetchImpl: async () => { throw new Error(`boom ${HEX}`); } }, limiter: () => true })(req({ token: HEX }));
  } finally { Object.assign(console, orig); }
  assert.ok(!logged.join("\n").includes("leak@") && !logged.join("\n").includes(HEX) && !logged.join("\n").includes(UNSUB));
});

/* ---------------------------------------------- pages / scanner safety ---------------------------------------------- */

test("pages: GET rendering never calls the CRM; tokens are spent only from the confirm button; noindex + no-referrer set", () => {
  for (const name of ["unsubscribe", "resubscribe"]) {
    const page = readFileSync(new URL(`../app/newsletter/${name}/page.jsx`, import.meta.url), "utf8");
    assert.match(page, /index: false, follow: false, nocache: true/);
    assert.match(page, /referrer: "no-referrer"/);
    assert.match(page, /force-dynamic/);
    assert.match(page, /linkMatchesConfiguredTenant/);
    assert.ok(!/fetch\(|unsubscribeFromNewsletter|confirmNewsletterResubscription|BLOG_API/.test(page), `${name} page must not call the API while rendering`);
  }
  const client = readFileSync(new URL("../components/newsletter/TokenActionClient.jsx", import.meta.url), "utf8");
  assert.equal((client.match(/fetch\(/g) || []).length, 1);
  assert.match(client, /async function confirm\(\)/);
  assert.ok(!/useEffect\([^]*fetch\(/.test(client.slice(client.indexOf("useEffect"), client.indexOf("async function confirm"))), "no request on mount");
  assert.match(client, /busy\.current/);
  assert.match(client, /history\.replaceState/);
});
