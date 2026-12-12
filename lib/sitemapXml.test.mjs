import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { CHILD_SITEMAPS, SITEMAP_LOCATIONS, SITEMAP_PAGES, SITEMAP_SERVICES, absoluteUrl, buildSitemapIndex, buildUrlset, escapeXml, pathsToEntries } from "./sitemapXml.mjs";
import { redirects } from "./redirects.mjs";

const SITE = "https://www.riochildrenshospital.com";
const ALL = [...SITEMAP_PAGES, ...SITEMAP_SERVICES, ...SITEMAP_LOCATIONS];
const pageFile = (path) => new URL(`../app${path === "/" ? "" : path}/page.jsx`, import.meta.url);

test("no duplicate paths across sitemaps", () => {
  assert.equal(new Set(ALL).size, ALL.length);
});

test("every listed path is a real, self-canonical, indexable, non-redirected page", () => {
  const redirected = new Set(redirects.map((r) => r.source));
  for (const path of ALL) {
    assert.ok(existsSync(pageFile(path)), `${path} has no page.jsx`);
    const src = readFileSync(pageFile(path), "utf8");
    assert.ok(!/index:\s*false/.test(src), `${path} is noindex`);
    assert.ok(path === "/blog" || src.includes(`canonical: "${path}"`), `${path} is not self-canonical`);
    assert.ok(!redirected.has(path), `${path} is redirected`);
    assert.ok(!path.startsWith("/api") && !path.includes("?") && !path.includes("thank-you") && !path.includes("newsletter"), `${path} must be excluded`);
  }
});

test("urls are https on the www host", () => {
  for (const { loc } of pathsToEntries(ALL, SITE)) assert.match(loc, /^https:\/\/www\.riochildrenshospital\.com(\/|\/[^?#]+)$/);
  assert.equal(absoluteUrl("/", SITE), `${SITE}/`);
  assert.equal(absoluteUrl("/about", `${SITE}/`), `${SITE}/about`);
});

test("urlset XML is valid, escaped, and omits lastmod when unknown", () => {
  const xml = buildUrlset([{ loc: `${SITE}/a?x=1&y=2` }, { loc: `${SITE}/b`, lastmod: new Date("2026-01-02T03:04:05Z") }]);
  assert.match(xml, /^<\?xml version="1.0" encoding="UTF-8"\?>\n<urlset xmlns="http:\/\/www\.sitemaps\.org\/schemas\/sitemap\/0\.9">/);
  assert.ok(xml.includes("/a?x=1&amp;y=2"));
  assert.equal((xml.match(/<lastmod>/g) ?? []).length, 1);
  assert.ok(xml.includes("<lastmod>2026-01-02T03:04:05.000Z</lastmod>"));
  assert.ok(!/priority|changefreq/.test(xml));
  assert.equal(escapeXml(`<&>"'`), "&lt;&amp;&gt;&quot;&apos;");
});

test("sitemap index references each child sitemap", () => {
  const xml = buildSitemapIndex(CHILD_SITEMAPS.map((p) => `${SITE}${p}`));
  assert.match(xml, /<sitemapindex xmlns="http:\/\/www\.sitemaps\.org\/schemas\/sitemap\/0\.9">/);
  for (const p of CHILD_SITEMAPS) {
    assert.ok(xml.includes(`<loc>${SITE}${p}</loc>`));
    assert.ok(existsSync(new URL(`../app${p}/route.js`, import.meta.url)), `${p} has no route`);
  }
});
