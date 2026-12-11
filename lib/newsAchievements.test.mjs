import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { CATEGORIES, NEWS_ITEMS } from "../data/newsAchievements.js";
import { buildNewsJsonLd } from "./newsAchievementsJsonLd.mjs";

const read = (p) => readFileSync(new URL(p, import.meta.url), "utf8");

test("data: six entries with the exact supplied source URLs, CTAs and valid categories", () => {
  assert.equal(NEWS_ITEMS.length, 6);
  assert.equal(new Set(NEWS_ITEMS.map((i) => i.id)).size, 6);
  const ids = new Set(CATEGORIES.map((c) => c.id));
  const expected = [
    ["https://indiabookofrecords.in/maximum-villagers-trained-in-cpr-in-a-day/", "View Recognition"],
    ["https://l-www.dinamalar.com/news/tamil-nadu-district-news-madurai/donate-breast-milk/4388783", "Read Full Article"],
    ["https://www.lotustimes.org/2025/04/26/human-milk-bank-opened-in-madurai-to-feed-babies-with-mothers-milk-thanks-to-rotary-club-initiative-with-rs-50-lakhs-project-cost/", "Read Full Article"],
    ["https://www.linkedin.com/posts/dr-m-saravanan-4502a4169_riochildrenshospital-ciiawards-healthcareexcellence-activity-7383335464205955072-NMdK", "View Announcement"],
    ["https://www.aiimsmadurai.edu.in/downloads/AnnualReport/Annual%20Report%20-%20ENGLISH%20-%202023-2024.pdf#page=112", "View Annual Report"],
    ["https://www.youtube.com/watch?v=Es-7lnc4P0k", "Watch Video"],
  ];
  NEWS_ITEMS.forEach((item, i) => {
    assert.deepEqual([item.url, item.cta], expected[i], item.id);
    assert.ok(ids.has(item.category) && item.description && item.source, item.id);
    if (item.image?.src.startsWith("/")) assert.ok(existsSync(new URL(`../public${item.image.src}`, import.meta.url)), item.image.src);
  });
  assert.equal(NEWS_ITEMS.find((i) => i.id === "cii-medclave-2025").dateLabel, null, "no date was supplied, none invented");
});

test("card: one anchor per card, new tab + noopener noreferrer, no nested anchors, one shared component", () => {
  const card = read("../components/news/NewsCard.jsx");
  assert.equal((card.match(/<a /g) || []).length, 1);
  assert.match(card, /target="_blank" rel="noopener noreferrer"/);
  const grid = read("../components/news/NewsFilterGrid.jsx");
  assert.match(grid, /<NewsCard item={item}/);
  assert.ok(!/featured/.test(grid + card + read("../components/news/NewsAchievementsPage.jsx")), "no featured card");
});

test("json-ld: breadcrumb + collection page + item list", () => {
  const graph = buildNewsJsonLd(NEWS_ITEMS, "https://example.com/")["@graph"];
  assert.deepEqual(graph.map((n) => n["@type"]), ["BreadcrumbList", "CollectionPage", "ItemList"]);
  assert.equal(graph[0].itemListElement[1].item, "https://example.com/news-and-achievements");
  assert.equal(graph[2].numberOfItems, 6);
  assert.equal(graph[2].itemListElement[0].url, "https://indiabookofrecords.in/maximum-villagers-trained-in-cpr-in-a-day/");
  assert.equal(graph[2].itemListElement[5].url, "https://www.youtube.com/watch?v=Es-7lnc4P0k");
});

test("wiring: footer quick link + sitemap, not in main/mobile nav, no CRM/newsletter/feedback/env", () => {
  assert.match(read("../components/shared/SiteFooter.jsx"), /href="\/news-and-achievements"/);
  assert.match(read("../app/sitemap.js"), /"\/news-and-achievements"/);
  for (const nav of ["../components/blog/BlogHeader.jsx", "../components/shared/MobileNav.jsx"]) assert.ok(!read(nav).includes("news-and-achievements"), nav);
  const page = [read("../app/news-and-achievements/page.jsx"), read("../components/news/NewsAchievementsPage.jsx"), read("../components/news/NewsFilterGrid.jsx"), read("../components/news/NewsCard.jsx"), read("../data/newsAchievements.js")].join("\n");
  assert.ok(!/BLOG_API|process\.env|NewsletterForm|FeedbackWidget|blogApi|fetch\(/.test(page));
  assert.match(read("../app/news-and-achievements/page.jsx"), /canonical: "\/news-and-achievements"/);
});
