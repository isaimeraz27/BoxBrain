const FETCH_TIMEOUT_MS = 20_000;
const MAX_HTML_BYTES = 2_000_000;
const USER_AGENT =
  "Mozilla/5.0 (compatible; BoxBrain/1.0; +https://github.com/isaimeraz27/BoxBrain)";

export type FetchedPage = {
  finalUrl: string;
  html: string;
  text: string;
  title: string;
};

function stripHtmlToText(html: string): string {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 80_000);
}

function normalizeFetchUrl(url: string): string {
  const parsed = new URL(url);
  parsed.hash = "";
  return parsed.toString();
}

export async function fetchPage(url: string): Promise<FetchedPage> {
  const fetchUrl = normalizeFetchUrl(url);
  const parsed = new URL(fetchUrl);
  if (!["http:", "https:"].includes(parsed.protocol)) {
    throw new Error("Only http and https URLs are supported");
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);

  try {
    const response = await fetch(fetchUrl, {
      signal: controller.signal,
      headers: {
        "User-Agent": USER_AGENT,
        Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
        "Accept-Language": "en-US,en;q=0.9",
      },
      redirect: "follow",
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status} fetching ${fetchUrl}`);
    }

    const contentType = response.headers.get("content-type") ?? "";
    if (!contentType.includes("text/html") && !contentType.includes("application/xhtml")) {
      throw new Error(`Unsupported content type: ${contentType || "unknown"}`);
    }

    const buffer = await response.arrayBuffer();
    if (buffer.byteLength > MAX_HTML_BYTES) {
      throw new Error("Page too large to process");
    }

    const html = new TextDecoder("utf-8", { fatal: false }).decode(buffer);
    const finalUrl = response.url || url;
    const titleMatch = html.match(/<title[^>]*>([^<]*)<\/title>/i);
    const title = titleMatch?.[1]?.trim() || parsed.hostname;

    return {
      finalUrl,
      html,
      text: stripHtmlToText(html),
      title,
    };
  } finally {
    clearTimeout(timeout);
  }
}
