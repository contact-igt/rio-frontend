import { formatDate } from "@/lib/blogFormat.mjs";
import NewsletterForm from "@/components/newsletter/NewsletterForm";
import SafeImage from "./SafeImage";
import FeedbackWidget from "./FeedbackWidget";
import { AppointmentCard, BlogCategoryList, Comparison, Cta, DataTable, Disclaimer, Expert, Faq, Numbered, Prose, RelatedBlogList, Share, Takeaways, TocList } from "./Blocks";
import styles from "./article.module.css";

function Meta({ header, extra = [] }) {
  const published = formatDate(header.publishedAt);
  const updated = formatDate(header.updatedAt);
  const items = [header.author, published && `Published ${published}`, updated && updated !== published && `Updated ${updated}`, ...extra].filter(Boolean);
  if (!items.length) return null;
  return (
    <p className={styles.meta}>
      {items.map((item, index) => <span key={index}>{item}</span>)}
    </p>
  );
}

function Breadcrumbs({ items }) {
  if (!items?.length) return null;
  return <nav aria-label="Breadcrumb" className={styles.crumbs}>{items.map((crumb, index) => <span key={`${crumb}-${index}`}>{crumb}</span>)}</nav>;
}

function Header({ header, extra }) {
  return (
    <header className={styles.header}>
      {header.image ? <div className={styles.featured}><SafeImage image={header.image} alt={header.image.alt || header.title} priority /></div> : null}
      <h1>{header.title}</h1>
      {header.excerpt ? <p className={styles.excerpt}>{header.excerpt}</p> : null}
      <Meta header={header} extra={extra} />
    </header>
  );
}

function Hero({ header, meta, extra = [] }) {
  const items = [meta?.reviewer && `Reviewed by ${meta.reviewer}`, meta?.readingTime, ...extra].filter(Boolean);
  return (
    <section className={styles.hero} data-has-image={header.image ? "true" : "false"}>
      {header.image ? <SafeImage className={styles.heroImage} image={header.image} alt="" priority /> : null}
      <div className={styles.heroShade} />
      <div className={styles.heroInner}>
        <Breadcrumbs items={meta?.breadcrumb} />
        {meta?.category ? <span className={styles.badge}>{meta.category}</span> : null}
        <h1>{header.title}</h1>
        {header.excerpt ? <p className={styles.heroExcerpt}>{header.excerpt}</p> : null}
        <Meta header={header} extra={items} />
      </div>
    </section>
  );
}

/** template_1 v1 and the safe fallback for unknown/invalid templates. */
export function PlainArticle({ model }) {
  return (
    <article className={styles.article} data-template="template_1" data-template-version="1" data-fallback={model.fallback ? "true" : "false"}>
      <div className={styles.narrow}>
        <Header header={model.header} />
        {model.html ? <Prose html={model.html} /> : null}
      </div>
    </article>
  );
}

export function TemplateOneV2({ model }) {
  const { blocks, header } = model;
  return (
    <article className={styles.article} data-template="template_1" data-template-version="2">
      <Hero header={header} meta={blocks.hero} />
      <div className={styles.narrow}>
        {model.html ? <Prose html={model.html} /> : null}
        {blocks.takeaways ? <Takeaways model={blocks.takeaways} /> : null}
        {blocks.comparison ? <Comparison model={blocks.comparison} /> : null}
        {blocks.numbered ? <Numbered model={blocks.numbered} /> : null}
        {blocks.expert ? <Expert model={blocks.expert} /> : null}
        {blocks.cta ? <Cta model={blocks.cta} /> : null}
        {blocks.faq ? <Faq model={blocks.faq} layout={blocks.faq.layout} defaultOpen={blocks.faq.defaultOpen} /> : null}
        {(blocks.feedback || blocks.share) ? <div className={styles.engagement} data-feedback={blocks.feedback ? "true" : "false"} data-share={blocks.share ? "true" : "false"}>
          {blocks.feedback ? <FeedbackWidget slug={model.slug} prompt={blocks.feedback.prompt} /> : null}
          {blocks.share ? <Share title={header.title} /> : null}
        </div> : null}
        {blocks.disclaimer ? <Disclaimer text={blocks.disclaimer} /> : null}
      </div>
    </article>
  );
}

export function TemplateTwo({ model }) {
  const { blocks, header, ids, sidebar } = model;
  const actions = sidebar ? [sidebar.book, sidebar.call].filter(Boolean) : [];
  const hasSidebar = Boolean(model.toc.length || actions.length || model.newsletter);
  return (
    <article className={styles.article} data-template="template_2" data-template-version="1">
      <Hero header={header} meta={blocks.hero} />
      <div className={styles.withSidebar} data-has-sidebar={hasSidebar ? "true" : "false"}>
        <div className={styles.mainCol}>
          {blocks.takeaways ? <Takeaways id={ids.takeaways} model={blocks.takeaways} /> : null}
          {model.html ? <Prose id={ids.intro} html={model.html} /> : null}
          {blocks.comparison ? <Comparison id={ids.comparison} model={blocks.comparison} /> : null}
          {blocks.numbered ? <Numbered id={ids.numbered} model={blocks.numbered} style="circle" /> : null}
          {blocks.expert ? <Expert id={ids.expert} model={blocks.expert} /> : null}
          {blocks.cta ? <Cta id={ids.guidance} model={blocks.cta} style="blue" /> : null}
          {blocks.faq ? <Faq id={ids.faq} model={blocks.faq} layout={blocks.faq.layout} defaultOpen={blocks.faq.defaultOpen} /> : null}
          {(blocks.feedback || blocks.share) ? <div className={styles.engagement} data-feedback={blocks.feedback ? "true" : "false"} data-share={blocks.share ? "true" : "false"}>
            {blocks.feedback ? <FeedbackWidget slug={model.slug} prompt={blocks.feedback.prompt} /> : null}
            {blocks.share ? <Share title={header.title} align="left" /> : null}
          </div> : null}
          {blocks.disclaimer ? <Disclaimer text={blocks.disclaimer} /> : null}
        </div>
        {hasSidebar ? <aside className={styles.sideCol}>
          <TocList items={model.toc} />
          {sidebar ? <AppointmentCard heading={sidebar.heading} description={sidebar.description} actions={actions} /> : null}
          {model.newsletter ? <NewsletterForm source="blog_sidebar" variant="sidebar" heading={model.newsletter.heading} description={model.newsletter.description} placeholder={model.newsletter.placeholder} buttonLabel={model.newsletter.buttonLabel} /> : null}
        </aside> : null}
      </div>
    </article>
  );
}

function CustomNode({ node, header, slug, toc }) {
  const s = node.settings;
  switch (node.type) {
    case "hero":
      if (node.meta.headerStyle === "article") {
        const published = header.publishedAt ? new Date(header.publishedAt) : null;
        return (
          <header className={styles.articleHeader}>
            <Breadcrumbs items={node.meta.breadcrumb} />
            {header.image ? <div className={styles.featured}><SafeImage image={header.image} alt={header.image.alt || header.title} priority /></div> : null}
            <div className={styles.articleHeaderRow}>
              {published ? <time className={styles.dateBadge} dateTime={header.publishedAt}><b>{formatDate(header.publishedAt, { day: "2-digit" })}</b><span>{formatDate(header.publishedAt, { month: "short" }).toUpperCase()}</span></time> : null}
              <h1>{header.title}</h1>
            </div>
            {header.excerpt ? <p className={styles.excerpt}>{header.excerpt}</p> : null}
            <Meta header={{ ...header, publishedAt: null }} extra={[node.meta.category, node.meta.reviewer && `Reviewed by ${node.meta.reviewer}`, node.meta.readingTime]} />
          </header>
        );
      }
      return (
        <header className={styles.customHero} data-height={s.height} data-alignment={s.alignment} data-overlay={s.overlay} data-has-image={header.image ? "true" : "false"}>
          {header.image ? <SafeImage className={styles.customHeroImage} image={header.image} alt="" priority /> : null}
          <div className={styles.customHeroShade} aria-hidden="true" />
          <div className={styles.customHeroContent}>
            <Breadcrumbs items={node.meta.breadcrumb} />
            {node.meta.category ? <span className={styles.badgeSoft}>{node.meta.category}</span> : null}
            <h1>{header.title}</h1>
            {header.excerpt ? <p className={styles.customHeroExcerpt}>{header.excerpt}</p> : null}
            <Meta header={header} extra={[node.meta.reviewer && `Reviewed by ${node.meta.reviewer}`, node.meta.readingTime]} />
          </div>
        </header>
      );
    case "rich_article_content": return <Prose html={node.html} size={s.fontSize} relaxed={s.lineHeight === "relaxed"} />;
    case "key_takeaways": return <Takeaways model={node.model} variant={s.variant} columns={s.columns} />;
    case "image_comparison": return <Comparison model={node.model} columns={s.columns} ratio={s.imageRatio} />;
    case "numbered_list": return <Numbered model={node.model} style={s.style} />;
    case "expert_quote": return <Expert model={node.model} orientation={s.orientation} background={s.background} />;
    case "medical_cta": return <Cta model={node.model} style={s.style} layout={s.buttonLayout} />;
    case "faq": return <Faq model={node.model} layout={s.layout} defaultOpen={s.defaultOpen} />;
    case "medical_disclaimer": return <Disclaimer text={node.text} variant={s.variant} />;
    case "feedback": return <FeedbackWidget slug={slug} prompt={node.prompt} showPrompt={node.showPrompt} />;
    case "share": return <Share title={header.title} align={s.alignment} />;
    case "table": return <DataTable model={node.model} variant={s.variant} headerStyle={s.headerStyle} alignment={s.alignment} maxRows={s.maxRows} maxColumns={s.maxColumns} />;
    case "article_table_of_contents": return <div className={node.sticky ? styles.sticky : undefined}><TocList items={node.items} activeLabel="Table of contents" /></div>;
    case "appointment_card": return <AppointmentCard heading={node.heading} actions={[{ label: node.label, url: node.url }]} />;
    case "newsletter_card": return <NewsletterForm source="blog_custom_block" variant="sidebar" heading={node.heading} description={node.description} buttonLabel={node.buttonLabel} />;
    case "blog_categories": return <BlogCategoryList items={node.items} heading={node.settings.heading} maxItems={node.settings.maxItems} showCount={node.settings.showCount} />;
    case "recent_related_blogs": return <RelatedBlogList items={node.items} recentItems={node.recentItems} relatedItems={node.relatedItems} mode={node.settings.mode} heading={node.settings.heading} maxItems={node.settings.maxItems} showImage={node.settings.showImage} showDate={node.settings.showDate} currentSlug={slug} />;
    case "spacer": return <div className={styles.spacer} data-size={s.size} aria-hidden="true" />;
    case "divider": return <hr className={styles.divider} data-style={s.style} />;
    default: return null;
  }
}

export function CustomArticle({ model }) {
  const { page, sections, header } = model;
  return (
    <article className={styles.article} data-template="custom_template" data-page-width={page.contentWidth} data-page-background={page.background} data-page-spacing={page.spacing} data-page-typography={page.typography}>
      {sections.map((section) => (
        <section key={section.id} className={styles.section} data-layout={section.slots.length === 1 ? "full_width" : section.layout} data-slot-count={section.slots.length} data-strategy={section.strategy} data-width={section.width === "inherit" ? page.contentWidth : section.width} data-background={section.background} data-pad-top={section.paddingTop === "inherit" ? page.spacing : section.paddingTop} data-pad-bottom={section.paddingBottom === "inherit" ? page.spacing : section.paddingBottom}>
          <div className={styles.sectionInner}>
            {section.slots.map((slot) => (
              <div key={slot.id} className={styles.slot}>
                {slot.nodes.map((node) => <CustomNode key={node.id} node={node} header={header} slug={model.slug} />)}
              </div>
            ))}
          </div>
        </section>
      ))}
    </article>
  );
}

export default function ArticleRenderer({ model }) {
  switch (model.kind) {
    case "template_1_v2": return <TemplateOneV2 model={model} />;
    case "template_2": return <TemplateTwo model={model} />;
    case "custom": return <CustomArticle model={model} />;
    default: return <PlainArticle model={model} />;
  }
}
