import test from "node:test";
import assert from "node:assert/strict";
import { addHeadingIds, safeUrl, sanitizeHtml } from "./blogHtml.mjs";

test("sanitize: keeps Tiptap formatting", () => {
  const html = '<h2>Title</h2><p>Hello <strong>bold</strong> <em>it</em> <u>u</u><br></p><ul><li>a</li></ul><ol><li>b</li></ol><blockquote><p>q</p></blockquote><hr><h3>Sub</h3><h4>Sub2</h4>';
  assert.equal(sanitizeHtml(html), html);
});

test("sanitize: tables, figures and https images survive", () => {
  const out = sanitizeHtml('<table><thead><tr><th scope="col" colspan="2">H</th></tr></thead><tbody><tr><td>1</td></tr></tbody></table><figure><img src="https://cdn.example.com/a.webp" alt="A &amp; B" width="100"><figcaption>Cap</figcaption></figure>');
  assert.match(out, /<table><thead><tr><th colspan="2" scope="col">H<\/th><\/tr><\/thead>/);
  assert.match(out, /<img src="https:\/\/cdn\.example\.com\/a\.webp" alt="A &amp; B" loading="lazy" decoding="async" width="100">/);
  assert.match(out, /<figcaption>Cap<\/figcaption>/);
});

test("sanitize: scripts, handlers, iframes, svg and styles never survive", () => {
  const evil = '<p onclick="x()" style="a:b" class="c">hi<script>alert(1)</script></p><iframe src="https://e.com"></iframe><svg onload=1><p>s</p></svg><style>p{}</style><object data=x></object><img src=x onerror=alert(1)><img src="javascript:alert(1)"><form action=x><button>b</button></form><!-- c --><math><mi>x</mi></math>';
  const out = sanitizeHtml(evil);
  for (const bad of ["script", "onclick", "onerror", "iframe", "svg", "style", "object", "javascript", "<form", "<button", "<!--", "<math", "class="]) {
    assert.ok(!out.toLowerCase().includes(bad), `${bad} leaked: ${out}`);
  }
  assert.match(out, /^<p>hi<\/p>/);
});

test("sanitize: unsafe link schemes are neutralised, safe ones get rel", () => {
  const out = sanitizeHtml('<a href="jav&#x61;script:alert(1)">x</a><a href="java\tscript:1">y</a><a href="data:text/html,1">z</a><a href="vbscript:1">w</a><a href="https://ok.com/p?a=1&b=2" onmouseover="1">ok</a><a href="tel:+91999">t</a><a href="/doctors">r</a><a href="//evil.com">p</a>');
  assert.ok(!/javascript|vbscript|data:|evil\.com/i.test(out), out);
  assert.match(out, /<a href="https:\/\/ok\.com\/p\?a=1&amp;b=2" rel="noopener noreferrer" target="_blank">ok<\/a>/);
  assert.match(out, /<a href="tel:\+91999" rel="noopener noreferrer">t<\/a>/);
  assert.match(out, /<a href="\/doctors" rel="noopener noreferrer">r<\/a>/);
  assert.ok(out.includes("x") && out.includes("y"), "link text is kept");
});

test("sanitize: output is balanced and text is escaped", () => {
  assert.equal(sanitizeHtml("<p><strong>open"), "<p><strong>open</strong></p>");
  assert.equal(sanitizeHtml("a < b & c > d"), "a &lt; b &amp; c &gt; d");
  assert.equal(sanitizeHtml("<b>x</i></b>"), "<b>x</b>");
  assert.equal(sanitizeHtml(null), "");
  assert.equal(sanitizeHtml("<script>never closed"), "");
});

test("safeUrl: validation rules", () => {
  assert.equal(safeUrl("https://a.com/x"), "https://a.com/x");
  assert.equal(safeUrl("javascript:alert(1)"), null);
  assert.equal(safeUrl("https://user:pw@a.com"), null);
  assert.equal(safeUrl("/book", { allowRelative: true }), "/book");
  assert.equal(safeUrl("//a.com", { allowRelative: true }), null);
  assert.equal(safeUrl("/book"), null);
  assert.equal(safeUrl("tel:+9199", { protocols: ["tel:"] }), "tel:+9199");
  assert.equal(safeUrl(42), null);
});

test("addHeadingIds: stable ids with duplicate handling and a toc", () => {
  const { html, toc } = addHeadingIds("<h2>Causes &amp; Risks</h2><p>x</p><h3>Risks</h3><h2>Causes &amp; Risks</h2><h2></h2>");
  assert.deepEqual(toc.map((t) => [t.id, t.level]), [["causes-risks", 2], ["risks", 3], ["causes-risks-2", 2]]);
  assert.match(html, /<h2 id="causes-risks">/);
  assert.match(html, /<h2 id="causes-risks-2">/);
});
