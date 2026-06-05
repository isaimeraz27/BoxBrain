import * as cheerio from "cheerio";

const SKIP_PATTERNS =
  /logo|icon|sprite|pixel|tracking|badge|banner-ad|avatar|favicon|spinner|placeholder\.svg/i;

const GALLERY_SELECTOR =
  '[class*="gallery"], [class*="product-image"], [class*="product_photo"], [data-gallery], [data-product-image], .woocommerce-product-gallery, #product-images';

export type ImageCandidateSource =
  | "og:image"
  | "twitter:image"
  | "json-ld"
  | "link"
  | "gallery"
  | "picture"
  | "img";

export type ImageCandidate = {
  url: string;
  score: number;
  source: ImageCandidateSource;
};

function resolveUrl(base: string, href: string): string | null {
  try {
    return new URL(href, base).href;
  } catch {
    return null;
  }
}

function scoreImage(
  src: string,
  alt: string,
  width?: string,
  height?: string,
  sourceBonus = 0,
): number {
  let score = sourceBonus;
  const w = width ? Number.parseInt(width, 10) : 0;
  const h = height ? Number.parseInt(height, 10) : 0;
  if (w >= 200 && h >= 200) {
    score += 30;
  }
  if (w >= 400 || h >= 400) {
    score += 20;
  }
  if (/product|hero|main|gallery|device|unit|sku/i.test(alt)) {
    score += 25;
  }
  if (/\.(jpg|jpeg|png|webp)(\?|$)/i.test(src)) {
    score += 10;
  }
  if (SKIP_PATTERNS.test(src) || SKIP_PATTERNS.test(alt)) {
    score -= 100;
  }
  if (src.startsWith("data:")) {
    score -= 50;
  }
  return score;
}

function mergeCandidateWithBase(
  map: Map<string, ImageCandidate>,
  baseUrl: string,
  href: string | undefined,
  source: ImageCandidateSource,
  alt = "",
  w?: string,
  h?: string,
  sourceBonus = 0,
): void {
  if (!href) {
    return;
  }
  const resolved = resolveUrl(baseUrl, href);
  if (!resolved) {
    return;
  }
  const score = scoreImage(resolved, alt, w, h, sourceBonus);
  if (score <= 0) {
    return;
  }
  const prev = map.get(resolved);
  if (!prev || score > prev.score) {
    map.set(resolved, { url: resolved, score, source });
  }
}

function pickLargestFromSrcset(srcset: string, baseUrl: string): string | undefined {
  let best: { url: string; w: number } | null = null;
  for (const part of srcset.split(",")) {
    const trimmed = part.trim();
    const [url, descriptor] = trimmed.split(/\s+/);
    if (!url) continue;
    const resolved = resolveUrl(baseUrl, url);
    if (!resolved) continue;
    const w =
      descriptor?.endsWith("w") && descriptor !== "w"
        ? Number.parseInt(descriptor, 10)
        : descriptor?.endsWith("x")
          ? Number.parseFloat(descriptor) * 400
          : 0;
    if (!best || w > best.w) {
      best = { url: resolved, w: w || 0 };
    }
  }
  return best?.url;
}

/** Collect ranked product image candidates from HTML and optional JSON-LD URLs. */
export function extractImageCatalog(
  html: string,
  baseUrl: string,
  jsonLdImages: string[] = [],
): ImageCandidate[] {
  const $ = cheerio.load(html);
  const candidates = new Map<string, ImageCandidate>();

  const add = (
    href: string | undefined,
    source: ImageCandidateSource,
    alt = "",
    w?: string,
    h?: string,
    sourceBonus = 0,
  ) => mergeCandidateWithBase(candidates, baseUrl, href, source, alt, w, h, sourceBonus);

  $('meta[property="og:image"], meta[name="og:image"]').each((_, el) => {
    add($(el).attr("content"), "og:image", "og:image", undefined, undefined, 40);
  });
  $('meta[property="twitter:image"], meta[name="twitter:image"]').each((_, el) => {
    add($(el).attr("content"), "twitter:image", "twitter:image", undefined, undefined, 35);
  });
  $('link[rel="image_src"]').each((_, el) => {
    add($(el).attr("href"), "link", "image_src", undefined, undefined, 25);
  });

  for (const url of jsonLdImages) {
    add(url, "json-ld", "json-ld", undefined, undefined, 45);
  }

  $(GALLERY_SELECTOR).find("img").each((_, el) => {
    const $el = $(el);
    add($el.attr("src"), "gallery", $el.attr("alt") ?? "", $el.attr("width"), $el.attr("height"), 20);
    add($el.attr("data-src"), "gallery", $el.attr("alt") ?? "", undefined, undefined, 20);
    const srcset = $el.attr("srcset");
    if (srcset) {
      add(pickLargestFromSrcset(srcset, baseUrl), "gallery", $el.attr("alt") ?? "", undefined, undefined, 25);
    }
  });

  $("picture source[srcset], picture source[src]").each((_, el) => {
    const $el = $(el);
    const srcset = $el.attr("srcset");
    if (srcset) {
      add(pickLargestFromSrcset(srcset, baseUrl), "picture", "picture", undefined, undefined, 15);
    } else {
      add($el.attr("src"), "picture", "picture", undefined, undefined, 15);
    }
  });

  $("img").each((_, el) => {
    const $el = $(el);
    add($el.attr("src"), "img", $el.attr("alt") ?? "", $el.attr("width"), $el.attr("height"));
    add($el.attr("data-src"), "img", $el.attr("alt") ?? "");
    add($el.attr("data-zoom-image"), "img", $el.attr("alt") ?? "", undefined, undefined, 15);
    add($el.attr("data-large-image"), "img", $el.attr("alt") ?? "", undefined, undefined, 15);
    const srcset = $el.attr("srcset");
    if (srcset) {
      add(pickLargestFromSrcset(srcset, baseUrl), "img", $el.attr("alt") ?? "", undefined, undefined, 10);
    }
  });

  return [...candidates.values()]
    .sort((a, b) => b.score - a.score)
    .slice(0, 16);
}

/** Rank candidate product image URLs from HTML (URLs only, for prompts). */
export function extractImageCandidates(html: string, baseUrl: string): string[] {
  return extractImageCatalog(html, baseUrl).map((c) => c.url);
}
