/**
 * Event promotions (header ticker + homepage pop-up). Standalone static configuration: no CRM, API or database.
 * Adding a future event = one more entry here + a poster under public/events/. No UI changes needed.
 *
 * All instants are IST (UTC+05:30). `promotionStart` / `promotionEnd` accept an ISO string with an explicit offset; a string
 * without an offset is read as IST. `competition.start/end` are IST calendar dates (end is inclusive).
 *
 * Fields
 *   id, enabled, showInTicker, showInPopup, priority (higher first)
 *   promotionStart (inclusive) / promotionEnd (exclusive): the event is promoted only inside this window, then disappears.
 *   title / shortTitle / season / titleTa / subtitle / subtitleTa / organizer / description (shown in the pop-up)
 *   ticker.text            – the scrolling announcement (optional `url` is used only when the event has no pop-up)
 *   poster                 – { src, width, height, alt }  (shown uncropped, object-fit: contain)
 *   competition            – { start, end }  drives the "Upcoming" → "Active" wording
 *   whatsapp               – { number, url }
 *   cta.upcoming / cta.active – { label, labelTa? } ; the CTA is hidden if the url or label is missing
 *   prizes                 – [{ rank, label }]
 *   popup                  – { delayMs }  (opens automatically on every homepage visit after the delay; closing it keeps it closed
 *                            for that visit. Visitors can always reopen it from the ticker.)
 */
export const EVENTS = [
  {
    id: "mangaiyarum-margaliyum-season-2",
    enabled: true,
    showInTicker: true,
    showInPopup: true,
    priority: 100,

    promotionStart: "2026-12-11T00:00:00+05:30", // advance promotion starts immediately
    promotionEnd: "2027-01-15T00:00:00+05:30", // stops at 00:00 IST on 15 January 2027

    organizer: "RIO Hospital for Women & Children",
    title: "Mangaiyarum Margaliyum – Season 2",
    shortTitle: "Mangaiyarum Margaliyum",
    season: "Season 2",
    titleTa: "மங்கையரும் மார்கழியும்",
    subtitle: "Digital Kolam Competition",
    subtitleTa: "டிஜிட்டல் கோலப்போட்டி",
    description: "Celebrate Margazhi by creating a kolam and sharing it in RIO Hospital's online competition.",

    ticker: {
      text: "மங்கையரும் மார்கழியும் – Season 2 | Digital Kolam Competition | 16 December 2026 – 14 January 2027 | Exciting Prizes Await! | View Event Details",
    },

    poster: {
      src: "/assets/Digital%20Kolam_Social%20Media.jpg.jpeg",
      width: 2500,
      height: 2500,
      alt: "Mangaiyarum Margaliyum Season 2 – Digital Kolam Competition poster by RIO Hospital, 16 December 2026 to 14 January 2027",
    },

    competition: { start: "2026-12-16", end: "2027-01-14" },

    whatsapp: { number: "+91 76390 75222", url: "https://wa.me/917639075222" },
    registrationUrl: "https://event.riochildrenshospital.com/",
    cta: {
      upcoming: { label: "Enquire on WhatsApp" },
      active: { label: "Submit Your Kolam on WhatsApp", labelTa: "உங்கள் கோலத்தை வாட்ஸ்அப்பில் அனுப்புங்கள்" },
    },

    prizes: [
      { rank: "1st Prize", label: "Refrigerator" },
      { rank: "2nd Prize", label: '32” LED TV' },
      { rank: "3rd Prize", label: "Silk Saree" },
    ],

    branches: ["Madurai", "Dindigul", "Madurai–Palanganatham", "Thanjavur"],

    popup: { delayMs: 2000 },
  },
];
