import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { EVENTS } from "../data/events.js";
import { formatCompetitionDates, getCta, getEventPhase, getPromotedEvents, hasPotentialPromotion, isPromotable, istInstant, pickAutoPopupEvent } from "./events.mjs";

const read = (p) => readFileSync(new URL(p, import.meta.url), "utf8");
const ev = EVENTS[0];
const at = (iso) => Date.parse(iso);

test("config: exact supplied event details", () => {
  assert.equal(ev.id, "mangaiyarum-margaliyum-season-2");
  assert.equal(ev.title, "Mangaiyarum Margaliyum – Season 2");
  assert.equal(ev.titleTa, "மங்கையரும் மார்கழியும்");
  assert.equal(ev.subtitleTa, "டிஜிட்டல் கோலப்போட்டி");
  assert.deepEqual(ev.competition, { start: "2026-12-16", end: "2027-01-14" });
  assert.equal(ev.whatsapp.url, "https://wa.me/917639075222");
  assert.equal(ev.whatsapp.number, "+91 76390 75222");
  assert.deepEqual(ev.prizes.map((p) => p.label), ["Refrigerator", "32” LED TV", "Silk Saree"]);
  assert.deepEqual(ev.popup, { delayMs: 2000 });
  assert.equal(ev.ticker.text, "மங்கையரும் மார்கழியும் – Season 2 | Digital Kolam Competition | 16 December 2026 – 14 January 2027 | Exciting Prizes Await! | View Event Details");
  assert.equal(ev.cta.active.labelTa, "உங்கள் கோலத்தை வாட்ஸ்அப்பில் அனுப்புங்கள்");
  const file = new URL(`../public${decodeURIComponent(ev.poster.src)}`, import.meta.url);
  assert.ok(existsSync(file) && /\.(webp|jpe?g|png)$/i.test(ev.poster.src));
  assert.deepEqual([ev.poster.width, ev.poster.height], [2500, 2500]);
});

test("schedule (IST): promotes from 11 Dec 2026, stops exactly at 00:00 IST on 15 Jan 2027", () => {
  assert.equal(isPromotable(ev, at("2026-12-10T23:59:59+05:30"), "ticker"), false);
  assert.equal(isPromotable(ev, at("2026-12-11T00:00:00+05:30"), "ticker"), true);
  assert.equal(isPromotable(ev, at("2027-01-14T23:59:59+05:30"), "popup"), true);
  assert.equal(isPromotable(ev, at("2027-01-15T00:00:00+05:30"), "ticker"), false, "expired");
  assert.equal(isPromotable(ev, at("2027-01-14T18:30:00Z"), "ticker"), false, "UTC 18:30 on 14 Jan is already 00:00 IST on 15 Jan");
  assert.equal(istInstant("2027-01-15T00:00:00"), at("2027-01-15T00:00:00+05:30"), "no offset = IST");
  assert.ok(Number.isNaN(istInstant(undefined)));
});

test("enabled / surface flags / invalid bounds", () => {
  const now = at("2026-12-20T10:00:00+05:30");
  assert.equal(isPromotable({ ...ev, enabled: false }, now, "ticker"), false);
  assert.equal(isPromotable({ ...ev, showInTicker: false }, now, "ticker"), false);
  assert.equal(isPromotable({ ...ev, showInTicker: false }, now, "popup"), true);
  assert.equal(isPromotable({ ...ev, showInPopup: false }, now, "popup"), false);
  assert.equal(isPromotable({ ...ev, promotionEnd: "garbage" }, now, "ticker"), false);
  assert.equal(hasPotentialPromotion(EVENTS, at("2027-02-01T00:00:00+05:30")), false);
  assert.equal(hasPotentialPromotion(EVENTS, at("2026-12-12T00:00:00+05:30")), true);
});

test("multiple events: priority order, expired ones drop out", () => {
  const other = { ...ev, id: "b", priority: 5 };
  const old = { ...ev, id: "c", priority: 999, promotionEnd: "2026-12-01T00:00:00+05:30" };
  const list = getPromotedEvents([other, old, ev], at("2026-12-20T00:00:00+05:30"), "ticker");
  assert.deepEqual(list.map((e) => e.id), [ev.id, "b"]);
});

test("phase wording: Upcoming + Enquire before 16 Dec IST, Active + Submit from 16 Dec IST", () => {
  const before = at("2026-12-15T23:59:59+05:30");
  const start = at("2026-12-16T00:00:00+05:30");
  assert.equal(getEventPhase(ev, before), "upcoming");
  assert.equal(getCta(ev, before).label, "Enquire on WhatsApp");
  assert.equal(getCta(ev, before).labelTa, null);
  assert.equal(getEventPhase(ev, start), "active");
  const cta = getCta(ev, start);
  assert.deepEqual([cta.label, cta.labelTa, cta.url], ["Submit Your Kolam on WhatsApp", "உங்கள் கோலத்தை வாட்ஸ்அப்பில் அனுப்புங்கள்", "https://wa.me/917639075222"]);
  assert.equal(getCta({ ...ev, whatsapp: {} }, start), null, "missing URL hides the CTA");
  assert.equal(getCta({ ...ev, cta: {} }, start), null, "missing label hides the CTA");
  assert.equal(formatCompetitionDates(ev), "16 December 2026 – 14 January 2027");
  assert.equal(formatCompetitionDates({}), null);
});

test("automatic pop-up: no frequency gate, schedule-aware, one event at a time", () => {
  const t = at("2026-12-12T10:00:00+05:30");
  assert.equal(pickAutoPopupEvent(EVENTS, t)?.id, ev.id);
  assert.equal(pickAutoPopupEvent(EVENTS, t + 1000)?.id, ev.id, "still eligible on the very next visit/refresh");
  assert.equal(pickAutoPopupEvent([{ ...ev, enabled: false }], t), null, "disabled");
  assert.equal(pickAutoPopupEvent([{ ...ev, showInPopup: false }], t), null);
  assert.equal(pickAutoPopupEvent(EVENTS, at("2027-01-15T00:00:00+05:30")), null, "expired");
  assert.equal(pickAutoPopupEvent(EVENTS, at("2026-12-10T00:00:00+05:30")), null, "not yet promoted");
  const low = { ...ev, id: "low", priority: 1 };
  assert.equal(pickAutoPopupEvent([low, ev], t).id, ev.id, "only the highest priority event opens");
});

test("wiring: mounted once in the root layout, homepage-only auto pop-up, no CRM/env/network", () => {
  assert.match(read("../app/layout.jsx"), /<EventPromotions reserveTicker=/);
  const manager = read("../components/events/EventPromotions.jsx");
  assert.match(manager, /pathname === "\/"/);
  assert.match(manager, /onOpen=\{open\}/);
  assert.ok(!/localStorage|sessionStorage|frequencyHours/.test(manager), "no storage gate on the automatic pop-up");
  assert.match(manager, /\[isHome, ready\]/, "one timer per homepage visit");
  assert.match(manager, /return \(\) => \{ clearTimeout\(timer\)/, "timer cancelled when leaving the homepage");
  const all = [manager, read("../components/events/EventTicker.jsx"), read("../components/events/EventModal.jsx"), read("../data/events.js"), read("./events.mjs")].join("\n");
  assert.ok(!/BLOG_API|process\.env|fetch\(|blogApi|NewsletterForm|FeedbackWidget/.test(all));
  const modal = read("../components/events/EventModal.jsx");
  for (const needle of ['aria-modal="true"', '"Escape"', 'e.key !== "Tab"', 'body.style.overflow = "hidden"', "previous.focus()", 'rel="noopener noreferrer"']) assert.ok(modal.includes(needle), needle);
});
