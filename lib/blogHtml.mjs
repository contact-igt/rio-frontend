/**
 * HTML + URL safety for CRM article content rendered on the public RIO site.
 *
 * The CRM already sanitizes content_html when an article is saved (p, br, strong, em, u, lists, a, blockquote, h2-h4, hr).
 * Everything is sanitized again here, because this site must not trust upstream content. It is an allowlist tokenizer: any
 * tag, attribute or URL that is not explicitly allowed is dropped, text is re-escaped, and the output is always balanced.
 */

const TEXT_TAGS = ["p", "br", "strong", "b", "em", "i", "u", "s", "sub", "sup", "code", "pre", "ol", "ul", "li", "blockquote", "h2", "h3", "h4", "hr"];
const TABLE_TAGS = ["table", "thead", "tbody", "tfoot", "tr", "th", "td", "caption", "colgroup", "col"];
const MEDIA_TAGS = ["figure", "figcaption", "img"];

const ALLOWED_ATTRIBUTES = {
  a: ["href", "target", "rel", "title"],
  img: ["src", "alt", "width", "height", "title"],
  th: ["colspan", "rowspan", "scope"],
  td: ["colspan", "rowspan"],
};
const ALLOWED_TAGS = new Set([...TEXT_TAGS, ...TABLE_TAGS, ...MEDIA_TAGS, "a"]);
const VOID_TAGS = new Set(["br", "hr", "img", "col"]);
// The element AND its contents are removed.
const DROP_WITH_CONTENT = new Set(["script", "style", "iframe", "object", "embed", "noscript", "template", "svg", "math", "textarea", "title", "head", "select", "option", "button", "form", "frameset", "applet", "audio", "video", "canvas"]);

const NAMED_ENTITIES = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", colon: ":", tab: "\t", newline: "\n", lpar: "(", rpar: ")" };

export function decodeEntities(value) {
  return String(value).replace(/&(#x[0-9a-f]+|#\d+|[a-z][a-z0-9]*);?/gi, (match, body) => {
    if (body[0] === "#") {
      const code = body[1].toLowerCase() === "x" ? Number.parseInt(body.slice(2), 16) : Number.parseInt(body.slice(1), 10);
      return Number.isFinite(code) && code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : "";
    }
    const named = NAMED_ENTITIES[body.toLowerCase()];
    return named === undefined ? match : named;
  });
}

const escapeAttribute = (value) => String(value).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
// Text keeps well-formed entities (&amp; &#39;) and escapes everything else.
const escapeText = (value) => String(value).replace(/&(?!(?:#\d+|#x[0-9a-f]+|[a-z][a-z0-9]*);)/gi, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/**
 * Validates an external or internal URL. Returns the normalized URL or null.
 * Decodes entities and strips control characters first, so `jav&#x61;script:` and `java\tscript:` are rejected.
 */
export function safeUrl(value, { protocols = ["http:", "https:"], allowRelative = false, maxLength = 2048 } = {}) {
  if (typeof value !== "string") return null;
  const cleaned = decodeEntities(value).replace(/[\u0000-\u001f\u007f-\u009f\s]+/g, (run) => (run.length ? "" : run)).trim();
  if (!cleaned || cleaned.length > maxLength) return null;
  if (allowRelative && cleaned.startsWith("/") && !cleaned.startsWith("//") && !cleaned.startsWith("/\\")) return cleaned;
  if (allowRelative && cleaned.startsWith("#")) return cleaned;
  try {
    const url = new URL(cleaned);
    if (!protocols.includes(url.protocol)) return null;
    if ((url.protocol === "http:" || url.protocol === "https:") && (url.username || url.password)) return null;
    return url.protocol === "tel:" || url.protocol === "mailto:" ? cleaned : url.toString();
  } catch {
    return null;
  }
}

const LINK_PROTOCOLS = ["http:", "https:", "mailto:", "tel:"];

function parseAttributes(source) {
  const attributes = {};
  const pattern = /([^\s"'<>\/=]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g;
  let match;
  while ((match = pattern.exec(source))) {
    const name = match[1].toLowerCase();
    if (!(name in attributes)) attributes[name] = match[2] ?? match[3] ?? match[4] ?? "";
  }
  return attributes;
}

function renderAttributes(tag, raw) {
  const allowed = ALLOWED_ATTRIBUTES[tag] ?? [];
  let out = "";
  if (tag === "a") {
    const href = safeUrl(raw.href, { protocols: LINK_PROTOCOLS, allowRelative: true });
    if (!href) return null; // an anchor without a safe destination becomes plain text
    out += ` href="${escapeAttribute(href)}" rel="noopener noreferrer"`;
    if (/^https?:/i.test(href)) out += ` target="_blank"`;
    if (allowed.includes("title") && raw.title) out += ` title="${escapeAttribute(decodeEntities(raw.title).slice(0, 200))}"`;
    return out;
  }
  if (tag === "img") {
    const src = safeUrl(raw.src, { protocols: ["http:", "https:"] });
    if (!src) return null;
    out += ` src="${escapeAttribute(src)}" alt="${escapeAttribute(decodeEntities(raw.alt ?? "").slice(0, 300))}" loading="lazy" decoding="async"`;
    for (const name of ["width", "height"]) if (/^\d{1,5}$/.test(raw[name] ?? "")) out += ` ${name}="${raw[name]}"`;
    return out;
  }
  for (const name of allowed) {
    const value = raw[name];
    if (value === undefined) continue;
    if (name === "scope" && !["row", "col", "rowgroup", "colgroup"].includes(value)) continue;
    if ((name === "colspan" || name === "rowspan") && !/^\d{1,2}$/.test(value)) continue;
    out += ` ${name}="${escapeAttribute(decodeEntities(value))}"`;
  }
  return out;
}

/** Returns allowlisted, balanced HTML. Never throws. */
export function sanitizeHtml(input, { maxLength = 500_000 } = {}) {
  if (typeof input !== "string" || !input) return "";
  const html = input.length > maxLength ? input.slice(0, maxLength) : input;
  const stack = []; // open tags that were actually emitted
  const skippedAnchors = []; // depth tracking for <a> without a safe href
  let out = "";
  let index = 0;

  while (index < html.length) {
    const lt = html.indexOf("<", index);
    if (lt === -1) {
      out += escapeText(html.slice(index));
      break;
    }
    if (lt > index) out += escapeText(html.slice(index, lt));

    if (html.startsWith("<!--", lt)) {
      const end = html.indexOf("-->", lt + 4);
      index = end === -1 ? html.length : end + 3;
      continue;
    }
    const tagMatch = /^<(\/?)([a-zA-Z][a-zA-Z0-9-]*)((?:"[^"]*"|'[^']*'|[^'">])*)>/.exec(html.slice(lt, lt + 20_000));
    if (!tagMatch) {
      // "<!doctype>", "<?xml", unterminated tag, or a literal "<": drop up to the next ">" for markup, else escape the "<".
      if (/^<[!?]/.test(html.slice(lt, lt + 2))) {
        const end = html.indexOf(">", lt);
        index = end === -1 ? html.length : end + 1;
      } else {
        out += "&lt;";
        index = lt + 1;
      }
      continue;
    }
    const [whole, closing, rawName, rawAttributes] = tagMatch;
    const name = rawName.toLowerCase();
    index = lt + whole.length;

    if (!closing && DROP_WITH_CONTENT.has(name)) {
      const closer = new RegExp(`</${name}\\s*>`, "i");
      const rest = html.slice(index);
      const found = closer.exec(rest);
      index = found ? index + found.index + found[0].length : html.length;
      continue;
    }
    if (!ALLOWED_TAGS.has(name)) continue; // unknown tag: drop the tag, keep (escaped) text

    if (closing) {
      if (name === "a" && skippedAnchors.length && skippedAnchors[skippedAnchors.length - 1] === stack.length) {
        skippedAnchors.pop();
        continue;
      }
      const position = stack.lastIndexOf(name);
      if (position === -1) continue;
      while (stack.length > position) out += `</${stack.pop()}>`;
      continue;
    }

    const attributes = renderAttributes(name, parseAttributes(rawAttributes));
    if (attributes === null) {
      if (name === "a") skippedAnchors.push(stack.length);
      continue;
    }
    if (VOID_TAGS.has(name)) {
      out += `<${name}${attributes}>`;
    } else {
      out += `<${name}${attributes}>`;
      stack.push(name);
    }
  }
  while (stack.length) out += `</${stack.pop()}>`;
  return out;
}

const plainText = (html) => decodeEntities(html.replace(/<[^>]*>/g, "")).replace(/\s+/g, " ").trim();

export function slugifyHeading(value) {
  return value.toLowerCase().trim().replace(/[^a-z0-9\s-]/g, "").replace(/\s+/g, "-").replace(/-+/g, "-").replace(/^-|-$/g, "") || "section";
}

/** Adds stable ids to h2-h4 of already-sanitized HTML and returns the table of contents (same slug rules as the CRM). */
export function addHeadingIds(safeHtml) {
  const counts = new Map();
  const toc = [];
  const html = safeHtml.replace(/<h([234])>([\s\S]*?)<\/h\1>/g, (match, level, body) => {
    const text = plainText(body);
    if (!text) return match;
    const base = slugifyHeading(text);
    const count = (counts.get(base) ?? 0) + 1;
    counts.set(base, count);
    const id = count === 1 ? base : `${base}-${count}`;
    toc.push({ id, text, level: Number(level) });
    return `<h${level} id="${id}">${body}</h${level}>`;
  });
  return { html, toc };
}

export const hasVisibleText = (html) => typeof html === "string" && plainText(html).length > 0;
