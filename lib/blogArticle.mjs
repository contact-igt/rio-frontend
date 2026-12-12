/**
 * Turns a published CRM article (see normalizeDetail in blogApi.mjs) into a render-ready, fully sanitized view model.
 *
 * This ports the CRM's public rendering rules (admin/src/components/blogs/templates/* and custom-template/*) without
 * importing any admin code: which blocks are visible, how media variants are resolved, how a custom template layout is
 * validated/normalized, and how the Article Header placement works. The React components only draw this model, so every
 * safety decision (HTML allowlist, URL validation, limits) lives here and is unit-tested.
 */
import { addHeadingIds, hasVisibleText, safeUrl, sanitizeHtml } from "./blogHtml.mjs";
import { pickImage } from "./blogApi.mjs";

const MAIN_CONTENT_BLOCK_ID = "article_content";
const LIMITS = { sections: 20, slots: 3, componentsPerSlot: 10, components: 60, list: 50, string: 2000, cell: 500 };
const SLOT_COUNT = { full_width: 1, content_sidebar: 2, two_column: 2, three_column: 3 };
const HEADER_HOST_LAYOUTS = ["content_sidebar", "two_column", "three_column"];
const RESPONSIVE_STRATEGIES = ["stack_on_mobile", "sidebar_below_on_tablet", "equal_columns", "main_sidebar", "three_to_two_to_one"];
const CTA_PROTOCOLS = ["http:", "https:", "tel:", "mailto:"];
const INTERNAL_BREADCRUMBS = new Map([
  ["/", "Home"], ["/blog", "Blog"], ["/about", "About"], ["/contact", "Contact"],
  ["/facilities", "Facilities"], ["/doctors", "Doctors"], ["/treatments", "Treatments"],
  ["/book-appointment", "Book Appointment"], ["/book-vaccine", "Book Vaccine"],
  ["/paediatric-super-specialities", "Pediatric Super Specialities"],
  ["/human-milk-bank", "Human Milk Bank"], ["/news-and-achievements", "News & Achievements"],
  ["/womens-hospital-madurai", "Women’s Hospital"], ["/childrens-hospital-madurai", "Children’s Hospital"],
]);

const str = (value, max = LIMITS.string) => (typeof value === "string" ? value.trim().slice(0, max) : "");
const list = (value, max = LIMITS.list) => (Array.isArray(value) ? value.slice(0, max) : []);
const record = (value) => (value && typeof value === "object" && !Array.isArray(value) ? value : {});
const link = (value) => safeUrl(value, { protocols: CTA_PROTOCOLS, allowRelative: true });

function breadcrumbLabel(value) {
  const label = str(value, 100);
  if (!label) return "";
  if (!/^(?:https?:\/\/|\/|[a-z][a-z\d+.-]*:)/i.test(label)) return label;
  let pathname;
  try {
    const parsed = new URL(label, "https://www.riochildrenshospital.com");
    if (parsed.origin !== "https://www.riochildrenshospital.com") return "";
    pathname = parsed.pathname.replace(/\/+$/, "") || "/";
  } catch {
    return "";
  }
  return INTERNAL_BREADCRUMBS.get(pathname) ?? "";
}

/** R2 variant (content → card → hero) from the hydrated media summary, else the hydrated URL. http(s) only. */
function blockImage(item) {
  const fromMedia = pickImage(record(item).media, ["content", "card", "hero"]);
  if (fromMedia) return fromMedia;
  const url = safeUrl(record(item).original_url ?? record(item).url, { protocols: ["http:", "https:"] });
  return url ? { url, width: null, height: null, alt: str(record(item).media?.alt_text, 300) } : null;
}

/* ---------------------------------------------- shared content blocks ---------------------------------------------- */

export const blockModels = {
  heroMeta(data) {
    const d = record(data);
    const reviewerName = str(record(d.reviewer).name, 200);
    const credentials = str(record(d.reviewer).credentials, 200);
    const minutes = Number(d.reading_time_minutes);
    return {
      category: str(d.category, 100),
      breadcrumb: list(d.breadcrumb, 8).map(breadcrumbLabel).filter(Boolean),
      reviewer: [reviewerName, credentials].filter(Boolean).join(", "),
      readingTime: Number.isFinite(minutes) && minutes > 0 && minutes < 1000 ? `${Math.round(minutes)} min read` : "",
      headerStyle: d.header_style === "article" ? "article" : "standard",
    };
  },
  takeaways(data) {
    const d = record(data);
    if (d.enabled !== true) return null;
    const items = list(d.items).map((item) => str(item)).filter(Boolean);
    return items.length ? { heading: str(d.heading, 200) || "Key Takeaways", items } : null;
  },
  comparison(data, { requireImage = false } = {}) {
    const d = record(data);
    if (d.enabled !== true) return null;
    const items = list(d.items, 12)
      .map((item) => ({ title: str(record(item).title, 200), description: str(record(item).description), image: blockImage(item) }))
      .filter((item) => (item.title || item.description) && (!requireImage || (item.title && item.description && item.image)));
    return items.length ? { heading: str(d.heading, 200) || "Visual comparison", items } : null;
  },
  numbered(data) {
    const d = record(data);
    if (d.enabled !== true) return null;
    const items = list(d.items).map((item) => ({ title: str(record(item).title, 200), description: str(record(item).description) })).filter((item) => item.title || item.description);
    return items.length ? { heading: str(d.heading, 200), items } : null;
  },
  expert(data) {
    const d = record(data);
    if (d.enabled !== true || !str(d.quote)) return null;
    return { quote: str(d.quote), name: str(d.name, 200), role: str(d.role, 200), image: blockImage(d), profileUrl: safeUrl(d.profile_url, { protocols: ["http:", "https:"] }) };
  },
  cta(data) {
    const d = record(data);
    if (d.enabled !== true) return null;
    const heading = str(d.heading, 200);
    const description = str(d.description);
    if (!heading && !description) return null;
    const button = (b) => {
      const label = str(record(b).label, 100);
      const url = link(record(b).url);
      return label && url ? { label, url } : null;
    };
    return { heading, description, primary: button(d.primary), secondary: button(d.secondary) };
  },
  faq(data) {
    const d = record(data);
    if (d.enabled !== true) return null;
    const items = list(d.items).map((item) => ({ question: str(record(item).question, 500), answer: str(record(item).answer) })).filter((item) => item.question && item.answer);
    const layout = ["accordion", "image_accordion", "qa_list"].includes(d.layout) ? d.layout : "accordion";
    const requestedOpen = d.default_open ?? d.defaultOpen;
    const defaultOpen = requestedOpen === "none" ? "none" : "first";
    return items.length ? { heading: str(d.heading, 200) || "Frequently asked questions", items, layout, defaultOpen } : null;
  },
  disclaimer(data) {
    const d = record(data);
    return d.enabled === false ? null : str(d.text) || null;
  },
  table(data, settings = {}) {
    const d = record(data);
    if (d.enabled !== true) return null;
    const maxRows = Math.max(1, Math.min(50, Number(settings.maxRows) || 4));
    const maxColumns = Math.max(1, Math.min(10, Number(settings.maxColumns) || 4));
    const headers = list(d.headers, maxColumns).map((cell) => str(cell, LIMITS.cell));
    const rows = list(d.rows, maxRows).map((row) => list(row, maxColumns).map((cell) => str(cell, LIMITS.cell))).filter((row) => row.length);
    return headers.length && rows.length ? { heading: str(d.heading, 200), content: str(d.content), headers, rows } : null;
  },
};

const DEFAULT_FEEDBACK_PROMPT = "Was this article helpful?";

/** Template 1 v2 / 2: feedback renders only when the published blocks_json carries a feedback block that is not disabled/hidden; an absent block means none. */
function feedbackModel(raw) {
  const data = record(raw);
  if (!Object.keys(data).length || data.enabled !== true || data.hidden === true) return null;
  return { prompt: str(data.prompt, 200) || DEFAULT_FEEDBACK_PROMPT, showPrompt: true };
}

/** Section blocks of Template 1 / Template 2 come from blocks_json.blocks.*; custom templates use custom_instances[blockId]. */
function systemBlocks(doc, { requireComparisonImage }) {
  const b = record(record(doc).blocks);
  return {
    hero: blockModels.heroMeta(b.hero),
    takeaways: blockModels.takeaways(b.key_takeaways),
    comparison: blockModels.comparison(b.image_comparison, { requireImage: requireComparisonImage }),
    numbered: blockModels.numbered(b.numbered_list),
    expert: blockModels.expert(b.expert_quote),
    cta: blockModels.cta(b.medical_cta),
    faq: blockModels.faq(b.faq),
    share: Object.hasOwn(b, "share") && record(b.share).enabled === true,
    feedback: feedbackModel(b.feedback),
    disclaimer: blockModels.disclaimer(b.disclaimer),
  };
}

/* ------------------------------------------------- system templates ------------------------------------------------ */

const T2_IDS = { takeaways: "key-takeaways", intro: "article-introduction", comparison: "visual-comparison", numbered: "numbered-list", expert: "doctor-insight", guidance: "medical-guidance", faq: "frequently-asked-questions" };

function template2Toc(blocks, html, richToc) {
  const toc = [];
  if (blocks.takeaways) toc.push({ id: T2_IDS.takeaways, text: blocks.takeaways.heading, level: 2 });
  if (html) {
    toc.push({ id: T2_IDS.intro, text: "Article Introduction", level: 2 });
    toc.push(...richToc.map((item) => ({ ...item, level: Math.min(4, item.level + 1) })));
  }
  if (blocks.comparison) toc.push({ id: T2_IDS.comparison, text: blocks.comparison.heading, level: 2 });
  if (blocks.numbered) toc.push({ id: T2_IDS.numbered, text: blocks.numbered.heading || "Symptoms", level: 2 });
  if (blocks.expert) toc.push({ id: T2_IDS.expert, text: "Doctor’s Insight", level: 2 });
  if (blocks.cta) toc.push({ id: T2_IDS.guidance, text: "Medical Guidance", level: 2 });
  if (blocks.faq) toc.push({ id: T2_IDS.faq, text: blocks.faq.heading, level: 2 });
  return toc;
}

function template2Sidebar(doc) {
  const a = record(record(record(doc).sidebar).appointment_cta);
  if (a.enabled === false || a.hidden === true) return null;
  const book = record(a.book_appointment);
  const call = record(a.call_now);
  const button = (b, urlValue) => {
    const label = str(b.label, 100);
    const url = link(urlValue);
    return b.enabled === false || !label || !url ? null : { label, url };
  };
  const heading = str(a.heading, 200);
  if (!heading) return null;
  return { heading, description: str(a.description), book: button(book, book.url), call: button(call, call.url ?? (call.phone ? `tel:${String(call.phone).replace(/[^\d+]/g, "")}` : "")) };
}

/* ------------------------------------------------- custom templates ------------------------------------------------ */

const ENUMS = {
  page: { contentWidth: ["narrow", "standard", "wide", "extra_wide", "full"], background: ["white", "soft_gray", "brand_tint"], spacing: ["compact", "normal", "spacious"], typography: ["editorial", "modern", "clinical"] },
  hero: { height: ["compact", "standard", "tall"], alignment: ["left", "center"], overlay: ["light", "medium", "strong"] },
  rich_article_content: { fontSize: ["small", "medium", "large"], lineHeight: ["normal", "relaxed"] },
  key_takeaways: { variant: ["soft", "bordered"], columns: ["one", "two"] },
  image_comparison: { columns: ["one", "two", "three"], imageRatio: ["square", "landscape"] },
  numbered_list: { style: ["circle", "simple"] },
  expert_quote: { orientation: ["horizontal", "stacked"], background: ["soft", "white"] },
  medical_cta: { style: ["navy", "blue"], buttonLayout: ["inline", "stacked"] },
  faq: { layout: ["accordion", "image_accordion", "qa_list"], defaultOpen: ["first", "none"] },
  share: { alignment: ["left", "center", "right"] },
  recent_related_blogs: { mode: ["recent", "related", "tabs"] },
  medical_disclaimer: { variant: ["standard", "prominent"] },
  table: { variant: ["striped", "bordered", "clean"], headerStyle: ["brand_sky", "dark_slate", "light_gray"], alignment: ["left", "center"] },
  spacer: { size: ["small", "medium", "large"] },
  divider: { style: ["solid", "dashed"] },
  section: { width: ["inherit", "narrow", "standard", "wide", "extra_wide", "full"], backgroundStyle: ["inherit", "white", "slate", "sky"], paddingTop: ["inherit", "compact", "normal", "spacious"], paddingBottom: ["inherit", "compact", "normal", "spacious"] },
};
const DEFAULT_PAGE = { contentWidth: "full", background: "white", spacing: "normal", typography: "editorial" };
const DEFAULT_SETTINGS = {
  hero: { height: "standard", alignment: "left", overlay: "medium" },
  rich_article_content: { fontSize: "medium", lineHeight: "relaxed" },
  key_takeaways: { variant: "soft", columns: "one" },
  image_comparison: { columns: "two", imageRatio: "landscape" },
  numbered_list: { style: "circle" },
  expert_quote: { orientation: "horizontal", background: "soft" },
  medical_cta: { style: "navy", buttonLayout: "inline" },
  faq: { layout: "qa_list", defaultOpen: "none" },
  share: { alignment: "center" },
  medical_disclaimer: { variant: "standard" },
  table: { variant: "striped", headerStyle: "brand_sky", alignment: "left", maxRows: 4, maxColumns: 4 },
  blog_categories: { heading: "Categories", maxItems: 8, showCount: false },
  recent_related_blogs: { heading: "", mode: "tabs", maxItems: 4, showImage: true, showDate: true },
  spacer: { size: "medium" },
  divider: { style: "solid" },
};
const CONTENT_KEYS = new Set(["hero", "rich_article_content", "key_takeaways", "image_comparison", "numbered_list", "expert_quote", "medical_cta", "faq", "feedback", "share", "medical_disclaimer", "table"]);
const SYSTEM_KEYS = new Set(["article_table_of_contents", "appointment_card", "newsletter_card", "blog_categories", "recent_related_blogs"]);
const STRUCTURAL_KEYS = new Set(["spacer", "divider"]);

function enumValue(allowed, value, fallback) {
  return allowed.includes(value) ? value : fallback;
}

function resolveSettings(key, raw) {
  const defaults = DEFAULT_SETTINGS[key];
  if (!defaults) return {};
  const source = record(raw);
  const allowed = ENUMS[key] ?? {};
  const ranges = { maxRows: [1, 50], maxColumns: [1, 10], maxItems: [1, key === "blog_categories" ? 20 : 10] };
  return Object.fromEntries(Object.entries(defaults).map(([name, fallback]) => {
    if (allowed[name]) return [name, enumValue(allowed[name], source[name], fallback)];
    if (typeof fallback === "boolean") return [name, typeof source[name] === "boolean" ? source[name] : fallback];
    if (typeof fallback === "number") {
      const [min, max] = ranges[name] ?? [0, Number.MAX_SAFE_INTEGER];
      const value = Number(source[name]);
      return [name, Number.isFinite(value) ? Math.max(min, Math.min(max, Math.round(value))) : fallback];
    }
    if (typeof fallback === "string") return [name, typeof source[name] === "string" ? str(source[name], 300) : fallback];
    return [name, fallback];
  }));
}

/** Validates + normalizes a published custom template snapshot. Returns null when it is unusable. */
export function normalizeCustomLayout(raw) {
  const config = record(raw);
  if (config.schemaVersion !== 1 || !Array.isArray(config.sections) || config.sections.length === 0) return null;
  const page = Object.fromEntries(Object.entries(DEFAULT_PAGE).map(([name, fallback]) => [name, enumValue(ENUMS.page[name], record(config.page)[name], fallback)]));
  let total = 0;
  const sections = [];
  for (const rawSection of config.sections.slice(0, LIMITS.sections)) {
    const section = record(rawSection);
    const layout = Object.hasOwn(SLOT_COUNT, section.layout) ? section.layout : null;
    if (!layout || section.enabled === false || !Array.isArray(section.slots)) continue;
    const settings = record(section.settings);
    const legacyBackground = ["white", "slate", "sky"].includes(section.background) ? section.background : "inherit";
    const slots = section.slots.slice(0, Math.min(SLOT_COUNT[layout], LIMITS.slots)).map((rawSlot, slotIndex) => {
      const components = [];
      for (const rawComponent of list(record(rawSlot).components, LIMITS.componentsPerSlot)) {
        const component = record(rawComponent);
        const key = component.componentKey;
        if (typeof key !== "string" || !(CONTENT_KEYS.has(key) || SYSTEM_KEYS.has(key) || STRUCTURAL_KEYS.has(key))) continue; // unknown components are skipped, never rendered
        if (component.enabled === false || total >= LIMITS.components) continue;
        total += 1;
        components.push({ id: str(component.id, 100) || `c${slotIndex}-${components.length}`, key, blockId: str(component.blockId, 100) || null, settings: record(component.settings) });
      }
      return { id: str(record(rawSlot).id, 100) || `slot-${slotIndex}`, components };
    });
    sections.push({
      id: str(section.id, 100) || `section-${sections.length}`,
      layout,
      strategy: enumValue(RESPONSIVE_STRATEGIES, section.responsiveStrategy, "stack_on_mobile"),
      width: enumValue(ENUMS.section.width, settings.width, "inherit"),
      background: enumValue(ENUMS.section.backgroundStyle, settings.backgroundStyle, legacyBackground),
      paddingTop: enumValue(ENUMS.section.paddingTop, settings.paddingTop, "inherit"),
      paddingBottom: enumValue(ENUMS.section.paddingBottom, settings.paddingBottom, "inherit"),
      slots,
    });
  }
  return sections.length ? { page, sections } : null;
}

/** True only when an enabled published custom placement needs the existing public summary endpoint. */
export function needsPublicBlogSummaries(article) {
  if (article?.template?.key !== "custom_template" || article.template.invalid) return false;
  const layout = normalizeCustomLayout(article.template.config);
  if (!layout) return false;
  const relatedIds = list(record(article.blocks).related_blog_ids).filter((id) => /^\d+$/.test(String(id)));
  return layout.sections.some((section) => section.slots.some((slot) => slot.components.some((component) => {
    if (component.key !== "recent_related_blogs") return false;
    const mode = resolveSettings(component.key, component.settings).mode;
    return mode === "recent" || mode === "tabs" || (mode === "related" && relatedIds.length > 0);
  })));
}

function customNode(component, ctx) {
  const { key, blockId, settings } = component;
  const instance = blockId ? record(record(ctx.doc).custom_instances)[blockId] : undefined;
  const data = record(instance);
  const base = { id: component.id, type: key };
  switch (key) {
    case "hero":
      return { ...base, settings: resolveSettings(key, settings), meta: blockModels.heroMeta(data) };
    case "rich_article_content": {
      const main = blockId === MAIN_CONTENT_BLOCK_ID;
      if (!main && data.enabled === false) return null;
      const raw = main ? ctx.article.contentHtml : data.html;
      const html = sanitizeHtml(raw);
      if (!hasVisibleText(html)) return null;
      const settingsResolved = resolveSettings(key, settings);
      return { ...base, settings: settingsResolved, html: main ? addHeadingIds(html).html : html };
    }
    case "key_takeaways": { const model = blockModels.takeaways(data); return model && { ...base, settings: resolveSettings(key, settings), model }; }
    case "image_comparison": { const model = blockModels.comparison(data); return model && { ...base, settings: resolveSettings(key, settings), model }; }
    case "numbered_list": { const model = blockModels.numbered(data); return model && { ...base, settings: resolveSettings(key, settings), model }; }
    case "expert_quote": { const model = blockModels.expert(data); return model && { ...base, settings: resolveSettings(key, settings), model }; }
    case "medical_cta": { const model = blockModels.cta(data); return model && { ...base, settings: resolveSettings(key, settings), model }; }
    case "faq": { const model = blockModels.faq(data); return model && { ...base, settings: resolveSettings(key, settings), model }; }
    case "medical_disclaimer": { const text = blockModels.disclaimer({ enabled: data.enabled, text: data.text }); return text ? { ...base, settings: resolveSettings(key, settings), text } : null; }
    case "feedback": return data.enabled === true ? { ...base, prompt: str(data.prompt, 200) || DEFAULT_FEEDBACK_PROMPT, showPrompt: settings.showPrompt !== false } : null;
    case "share": return data.enabled === true ? { ...base, settings: resolveSettings(key, settings) } : null;
    case "table": { const resolved = resolveSettings(key, settings); const model = blockModels.table(data, resolved); return model && { ...base, settings: resolved, model }; }
    case "article_table_of_contents": {
      const levels = list(settings.headingLevels, 3).filter((level) => [2, 3, 4].includes(level));
      const items = ctx.toc.filter((item) => (levels.length ? levels : [2, 3, 4]).includes(item.level));
      return items.length ? { ...base, items, sticky: settings.sticky !== false } : null;
    }
    case "appointment_card": {
      const url = link(settings.targetUrl);
      const label = str(settings.buttonLabel, 100);
      const heading = str(settings.heading, 200);
      return heading && label && url ? { ...base, heading, label, url } : null;
    }
    case "newsletter_card":
      if (settings.hidden === true) return null;
      {
        const heading = str(settings.heading, 120);
        const buttonLabel = str(settings.buttonLabel, 40);
        return heading && buttonLabel ? { ...base, heading, description: str(settings.description, 300), buttonLabel } : null;
      }
    case "blog_categories": {
      const resolved = resolveSettings(key, settings);
      return ctx.categories?.length ? { ...base, settings: resolved, items: ctx.categories } : null;
    }
    case "recent_related_blogs": {
      const resolved = resolveSettings(key, settings);
      const recentItems = list(ctx.recentBlogs);
      const relatedItems = list(ctx.relatedBlogs);
      const items = resolved.mode === "recent" ? recentItems : resolved.mode === "related" ? relatedItems : [];
      const hasItems = resolved.mode === "tabs" ? Boolean(recentItems.length || relatedItems.length) : items.length > 0;
      return hasItems
        ? { ...base, settings: resolved, items, recentItems, relatedItems }
        : null;
    }
    case "spacer": return { ...base, settings: resolveSettings(key, settings) };
    case "divider": return { ...base, settings: resolveSettings(key, settings) };
    default: return null;
  }
}

function buildCustom(article, publicData = {}) {
  const layout = normalizeCustomLayout(article.template.config);
  if (!layout) return null;
  const html = addHeadingIds(sanitizeHtml(article.contentHtml));
  const relatedIds = new Set(list(record(article.blocks).related_blog_ids).map(String));
  const ctx = {
    article,
    doc: article.blocks,
    toc: html.toc,
    categories: publicData.categories,
    recentBlogs: publicData.recentBlogs,
    relatedBlogs: list(publicData.recentBlogs).filter((item) => relatedIds.has(String(item.id))),
  };
  let sections = layout.sections.map((section) => ({
    ...section,
    slots: section.slots.map((slot) => ({ id: slot.id, nodes: slot.components.map((component) => customNode(component, ctx)).filter(Boolean) })),
  }));

  // A page has a single Hero: only the first active one renders.
  let hero = null;
  for (const section of sections) {
    for (const slot of section.slots) {
      slot.nodes = slot.nodes.filter((node) => {
        if (node.type !== "hero") return true;
        if (hero) return false;
        hero = node;
        node.host = { section: section.id, slot: slot.id };
        return true;
      });
    }
  }
  // "Article header": the Hero moves to the top of the first column of the first multi-column section.
  if (hero?.meta.headerStyle === "article") {
    const host = sections.find((section) => HEADER_HOST_LAYOUTS.includes(section.layout) && section.slots.length >= 2);
    if (host) {
      for (const section of sections) for (const slot of section.slots) slot.nodes = slot.nodes.filter((node) => node !== hero);
      host.slots[0].nodes.unshift(hero);
    }
  }
  sections = sections.map((section) => ({ ...section, slots: section.slots.filter((slot) => slot.nodes.length) }))
    .filter((section) => section.slots.length);
  return sections.length ? { page: layout.page, sections, hero } : null;
}

/** Template 2 sidebar newsletter card, from the published blocks_json.sidebar.newsletter. null (not rendered) when absent, disabled or hidden. */
function template2Newsletter(doc) {
  const n = record(record(record(doc).sidebar).newsletter);
  if (!Object.keys(n).length || n.enabled === false || n.hidden === true) return null;
  const heading = str(n.heading, 120);
  const description = str(n.description, 300);
  const placeholder = str(n.email_placeholder, 60);
  const buttonLabel = str(n.button_label, 40);
  return heading && description && placeholder && buttonLabel ? { heading, description, placeholder, buttonLabel } : null;
}

/* --------------------------------------------------- entry point ---------------------------------------------------- */

/**
 * @returns one of
 *  { kind: "template_1_v1" | "template_1_v2" | "template_2" | "custom" | "plain", ... } — "plain" is the safe fallback for
 *  unknown template versions and invalid/unusable custom layouts: title, image and sanitized content only.
 */
export function buildArticleModel(article, publicData = {}) {
  const safeHtml = sanitizeHtml(article.contentHtml);
  const { html, toc } = addHeadingIds(safeHtml);
  const header = { title: article.title, excerpt: article.excerpt, image: article.image, author: article.author, publishedAt: article.publishedAt, updatedAt: article.updatedAt };
  const { key, version } = article.template;
  const slug = article.slug;
  // Newsletter/feedback are never implied: they render only where the published template defines an enabled component
  // (Template 2 sidebar newsletter, a custom template's newsletter_card/feedback, blocks.feedback). Everything else gets none.
  const plain = (fallback = false) => ({ kind: "plain", fallback, header, html: hasVisibleText(html) ? html : "", newsletter: null });

  if (key === "template_1" && version === 1) return plain();
  if (key === "template_1" && version === 2) {
    const blocks = systemBlocks(article.blocks, { requireComparisonImage: true });
    return { kind: "template_1_v2", slug, header, html: hasVisibleText(html) ? html : "", blocks, disclaimer: blocks.disclaimer, newsletter: null };
  }
  if (key === "template_2" && version === 1) {
    const blocks = systemBlocks(article.blocks, { requireComparisonImage: false });
    const body = hasVisibleText(html) ? html : "";
    return { kind: "template_2", slug, header, html: body, blocks, ids: T2_IDS, toc: template2Toc(blocks, body, toc), sidebar: template2Sidebar(article.blocks), newsletter: template2Newsletter(article.blocks) };
  }
  if (key === "custom_template" && !article.template.invalid) {
    const custom = buildCustom(article, publicData);
    if (custom) return { kind: "custom", slug, header, ...custom, toc, newsletter: { placement: custom.sections.some((section) => section.slots.some((slot) => slot.nodes.some((node) => node.type === "newsletter_card"))) ? "block" : "none" } };
  }
  return plain(true);
}
