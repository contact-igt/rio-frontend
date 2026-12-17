// Test fixtures shaped like real GET /blogs/:slug responses (see backend serializePublicBlog / versionSummary).
const media = (name, extra = {}) => ({
  id: name,
  original_url: `https://cdn.example.com/${name}-original.webp`,
  alt_text: `${name} alt`,
  variants: { content: { url: `https://cdn.example.com/${name}-content.webp`, width: 900, height: 600 }, hero: { url: `https://cdn.example.com/${name}.webp` } },
  status: "active",
  ...extra,
});

export const blocksDoc = () => ({
  schema_version: 1,
  blocks: {
    hero: { category: "Pediatrics", breadcrumb: ["Home", "Blog"], reviewer: { name: "Dr. A", credentials: "MD" }, reading_time_minutes: 5 },
    key_takeaways: { enabled: true, heading: "Key Takeaways", items: ["Point one", " ", "Point two"] },
    image_comparison: { enabled: true, heading: "Compare", items: [
      { media_id: "1", title: "Before", description: "Desc before", url: "https://cdn.example.com/cmp-original.webp", media: media("cmp") },
      { media_id: null, title: "Text only", description: "No image" },
    ] },
    numbered_list: { enabled: true, heading: "Symptoms", items: [{ title: "One", description: "d1" }, { title: "Two", description: "d2" }] },
    expert_quote: { enabled: true, quote: "Care early.", name: "Dr. Expert", role: "Pediatrician", media_id: null, profile_url: "javascript:alert(1)", media: null },
    medical_cta: { enabled: true, heading: "Need help?", description: "Book now", primary: { label: "Book", url: "https://rio.example.com/book" }, secondary: { label: "Evil", url: "javascript:alert(1)" } },
    faq: { enabled: true, heading: "FAQ", items: [{ question: "Q1?", answer: "A1" }, { question: "", answer: "x" }] },
    feedback: { enabled: true, prompt: "Helpful?" },
    share: { enabled: true },
    disclaimer: { enabled: true, text: "For educational purposes only." },
  },
  sidebar: {
    appointment_cta: { heading: "Need care?", description: "Talk to us", book_appointment: { label: "Book", url: "/book-appointment" }, call_now: { label: "Call", phone: "+91 99999 99999", url: "tel:+919999999999" } },
    newsletter: { heading: "News", description: "d", email_placeholder: "e", button_label: "Join" },
  },
});

const CONTENT = "<h2>What is it?</h2><p>Body text with <strong>bold</strong>.</p><h3>Causes</h3><ul><li>One</li></ul>";

export const detail = (overrides = {}, version = {}) => ({
  id: "10",
  title: "Sample Article",
  slug: "sample-article",
  excerpt: "Excerpt",
  status: "published",
  featured_media: media("hero"),
  author: { id: "2", name: "Dr. Rio" },
  published_at: "2026-02-03T10:00:00.000Z",
  updated_at: "2026-02-04T10:00:00.000Z",
  published_version: {
    id: "20",
    title: "Sample Article",
    excerpt: "Excerpt",
    content_html: CONTENT,
    blocks_json: blocksDoc(),
    seo_title: "SEO Title",
    seo_description: "SEO description",
    canonical_url: "https://crm.example.com/blog/x",
    template_key: "template_1",
    template_version: 2,
    ...version,
  },
  ...overrides,
});

const comp = (id, componentKey, blockId, settings = {}) => ({ id, componentKey, blockId, enabled: true, settings });
export const customLayout = () => ({
  schemaVersion: 1,
  layoutId: "l1",
  metadata: { name: "Custom", description: "" },
  page: { contentWidth: "wide", background: "white", spacing: "normal", typography: "modern" },
  sections: [
    { id: "hero-only", layout: "full_width", responsiveStrategy: "stack_on_mobile", enabled: true, slots: [{ id: "a", name: "A", components: [comp("h", "hero", "hero1", { height: "tall" })] }] },
    { id: "main", layout: "content_sidebar", responsiveStrategy: "sidebar_below_on_tablet", enabled: true, slots: [
      { id: "main-slot", name: "Main", components: [
        comp("rc", "rich_article_content", "article_content"),
        comp("kt", "key_takeaways", "kt1"),
        comp("ic", "image_comparison", "ic1"),
        comp("nl", "numbered_list", "nl1"),
        comp("eq", "expert_quote", "eq1"),
        comp("cta", "medical_cta", "cta1"),
        comp("faq", "faq", "faq1", { layout: "accordion" }),
        comp("tb", "table", "tb1", { variant: "nonsense" }),
        comp("rc2", "rich_article_content", "rc2"),
        comp("fb", "feedback", "fb1"),
        comp("unk", "mystery_widget", null),
      ] },
      { id: "side", name: "Side", components: [
        comp("toc", "article_table_of_contents", undefined, { headingLevels: [2, 3], sticky: true }),
        comp("ap", "appointment_card", undefined, { heading: "Book", buttonLabel: "Go", targetUrl: "https://rio.example.com/appointments" }),
        comp("nc", "newsletter_card", undefined, { heading: "News", buttonLabel: "Join" }),
        comp("bc", "blog_categories", undefined, { heading: "Cats", maxItems: 4, showCount: false }),
        comp("rr", "recent_related_blogs", undefined, { heading: "R", mode: "recent", maxItems: 3, showImage: true, showDate: true }),
        comp("dv", "divider", undefined, { style: "dashed" }),
        comp("sp", "spacer", undefined, { size: "large" }),
      ] },
    ] },
    { id: "footer", layout: "full_width", responsiveStrategy: "stack_on_mobile", enabled: true, slots: [{ id: "f", name: "F", components: [comp("dis", "medical_disclaimer", "dis1"), comp("sh", "share", "sh1")] }] },
  ],
});

export const customDoc = () => ({
  schema_version: 1,
  blocks: blocksDoc().blocks,
  custom_instances: {
    hero1: { componentKey: "hero", category: "Care", breadcrumb: [], reviewer: { name: "", credentials: "" }, reading_time_minutes: 3 },
    kt1: { componentKey: "key_takeaways", enabled: true, heading: "Takeaways", items: ["A", "B"] },
    ic1: { componentKey: "image_comparison", enabled: true, heading: "Cmp", items: [{ media_id: "1", title: "T", description: "D", media: media("c1") }] },
    nl1: { componentKey: "numbered_list", enabled: true, heading: "Steps", items: [{ title: "S1", description: "d" }] },
    eq1: { componentKey: "expert_quote", enabled: true, quote: "Quote", name: "Dr. X", role: "MD", media_id: null, profile_url: "https://rio.example.com/dr-x" },
    cta1: { componentKey: "medical_cta", enabled: true, heading: "Call us", description: "Now", primary: { label: "Call", url: "tel:+919999999999" }, secondary: { label: "", url: "" } },
    faq1: { componentKey: "faq", enabled: true, heading: "FAQ", items: [{ question: "Q?", answer: "A." }] },
    tb1: { componentKey: "table", enabled: true, heading: "Table", content: "Intro", headers: ["Feature", "A", "B"], rows: [["x", "1", "2"], ["y", "3", "4"]] },
    rc2: { componentKey: "rich_article_content", enabled: true, content_json: {}, html: "<p>Extra</p><script>alert(1)</script>" },
    fb1: { componentKey: "feedback", enabled: true, prompt: "?" },
    dis1: { componentKey: "medical_disclaimer", enabled: true, text: "Disclaimer text" },
    sh1: { componentKey: "share", enabled: true },
  },
});
