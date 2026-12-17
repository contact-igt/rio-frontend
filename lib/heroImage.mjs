// Optimised hero variants (generated from the original PNGs: 800w + 1600w WebP, ~20-120 KB vs ~2 MB).
const HERO_BASES = new Set([
  "/assets/shared/hero1",
  "/assets/maternity/women",
  "/assets/maternity/hero",
  "/assets/nicu/advanced-nicu",
]);

/**
 * Props for an above-the-fold hero <img>: responsive WebP, eager loading, high fetch priority.
 * Unknown paths fall back to the original src (still eager/high priority) so nothing breaks.
 */
export function heroImgProps(src) {
  const base = src.replace(/\.png$/i, "");
  const common = { loading: "eager", fetchPriority: "high", decoding: "async" };
  if (!HERO_BASES.has(base)) return { src, ...common };
  return {
    src: `${base}-1600.webp`,
    srcSet: `${base}-800.webp 800w, ${base}-1600.webp 1600w`,
    sizes: "100vw",
    ...common,
  };
}
