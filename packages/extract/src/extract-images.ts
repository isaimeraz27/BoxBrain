import * as cheerio from "cheerio";

const SKIP_PATTERNS =
  /logo|icon|sprite|pixel|tracking|badge|banner-ad|avatar|favicon|spinner|placeholder\.svg/i;

function resolveUrl(base: string, href: string): string | null {
  try {
    return new URL(href, base).href;
  } catch {
    return null;
  }
}

function scoreImage(src: string, alt: string, width?: string, height?: string): number {
  let score = 0;
  const w = width ? Number.parseInt(width, 10) : 0;
  const h = height ? Number.parseInt(height, 10) : 0;
  if (w >= 200 && h >= 200) {
    score += 30;
  }
  if (w >= 400 || h >= 400) {
    score += 20;
  }
  if (/product|hero|main|gallery|device|unit/i.test(alt)) {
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

/** Rank candidate product image URLs from HTML. */
export function extractImageCandidates(html: string, baseUrl: string): string[] {
  const $ = cheerio.load(html);
  const candidates = new Map<string, number>();

  const add = (href: string | undefined, alt = "", w?: string, h?: string) => {
    if (!href) {
      return;
    }
    const resolved = resolveUrl(baseUrl, href);
    if (!resolved) {
      return;
    }
    const score = scoreImage(resolved, alt, w, h);
    if (score <= 0) {
      return;
    }
    const prev = candidates.get(resolved) ?? -Infinity;
    if (score > prev) {
      candidates.set(resolved, score);
    }
  };

  $('meta[property="og:image"], meta[name="og:image"]').each((_, el) => {
    add($(el).attr("content"), "og:image");
  });
  $('meta[property="twitter:image"], meta[name="twitter:image"]').each((_, el) => {
    add($(el).attr("content"), "twitter:image");
  });
  $('link[rel="image_src"]').each((_, el) => {
    add($(el).attr("href"), "image_src");
  });

  $("img").each((_, el) => {
    const $el = $(el);
    add($el.attr("src"), $el.attr("alt") ?? "", $el.attr("width"), $el.attr("height"));
    add($el.attr("data-src"), $el.attr("alt") ?? "");
    const srcset = $el.attr("srcset");
    if (srcset) {
      const first = srcset.split(",")[0]?.trim().split(/\s+/)[0];
      add(first, $el.attr("alt") ?? "");
    }
  });

  return [...candidates.entries()]
    .sort((a, b) => b[1] - a[1])
    .map(([url]) => url)
    .slice(0, 8);
}
