/** Pure scheduling / frequency logic for event promotions. All schedule instants are IST (UTC+05:30). */
const HAS_OFFSET = /(Z|[+-]\d{2}:?\d{2})$/i;
export const DEFAULT_POPUP = { delayMs: 2000 };

/** ISO string → epoch ms; a string without an explicit offset is read as IST. NaN when invalid/missing. */
export function istInstant(value) {
  if (typeof value !== "string" || !value.trim()) return NaN;
  const text = value.trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(text)) return Date.parse(`${text}T00:00:00+05:30`);
  return Date.parse(HAS_OFFSET.test(text) ? text : `${text}+05:30`);
}

/** Enabled, flagged for the surface, and inside [promotionStart, promotionEnd). Missing/invalid bounds never promote. */
export function isPromotable(event, now, surface) {
  if (!event || event.enabled !== true) return false;
  if (surface === "ticker" && event.showInTicker !== true) return false;
  if (surface === "popup" && event.showInPopup !== true) return false;
  const start = istInstant(event.promotionStart);
  const end = istInstant(event.promotionEnd);
  return Number.isFinite(start) && Number.isFinite(end) && now >= start && now < end;
}

export function getPromotedEvents(events, now, surface) {
  return events
    .filter((event) => isPromotable(event, now, surface))
    .sort((a, b) => (b.priority ?? 0) - (a.priority ?? 0) || istInstant(a.promotionStart) - istInstant(b.promotionStart));
}

/** True when the event could still be promoted at `now` or later (used to reserve ticker space on first paint). */
export function hasPotentialPromotion(events, now, surface = "ticker") {
  return events.some((e) => e?.enabled === true && (surface !== "ticker" || e.showInTicker === true) && istInstant(e.promotionEnd) > now);
}

/** "upcoming" until the competition's first IST day begins, then "active". */
export function getEventPhase(event, now) {
  const start = istInstant(event?.competition?.start);
  return Number.isFinite(start) && now < start ? "upcoming" : "active";
}

/** CTA for the current phase, or null (hidden) when the label or WhatsApp URL is missing. */
export function getCta(event, now) {
  const url = event?.whatsapp?.url;
  const cta = event?.cta?.[getEventPhase(event, now)];
  if (typeof url !== "string" || !/^https:\/\//.test(url) || !cta?.label) return null;
  return { label: cta.label, labelTa: cta.labelTa || null, url };
}

const dateFormat = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Kolkata" });
export function formatCompetitionDates(event) {
  const start = istInstant(event?.competition?.start);
  const end = istInstant(event?.competition?.end);
  if (!Number.isFinite(start)) return null;
  return Number.isFinite(end) ? `${dateFormat.format(start)} – ${dateFormat.format(end)}` : dateFormat.format(start);
}

/* ---------------------------------------------- automatic pop-up ---------------------------------------------- */

export const popupSettings = (event) => ({ ...DEFAULT_POPUP, ...(event?.popup ?? {}) });

/**
 * The event the homepage opens automatically: the highest-priority promotable pop-up event. There is deliberately no
 * frequency/storage gate — every homepage visit (fresh load, refresh, or internal navigation) opens it; the single modal in
 * EventPromotions guarantees it never stacks or reopens while the visitor stays on the page.
 */
export function pickAutoPopupEvent(events, now) {
  return getPromotedEvents(events, now, "popup")[0] ?? null;
}
