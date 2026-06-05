import * as cheerio from "cheerio";

export type ParsedPageContent = {
  title: string;
  meta_description?: string;
  json_ld: unknown[];
  spec_tables: { heading?: string; rows: { label: string; value: string }[] }[];
  definition_lists: { label: string; value: string }[];
  /** Key facts pulled from raw HTML (entity-encoded tables, etc.) */
  inline_specs: { label: string; value: string }[];
};

function decodeHtmlEntities(text: string): string {
  return text
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, "&")
    .replace(/\\\//g, "/")
    .replace(/\\r\\n/g, "\n")
    .replace(/\\n/g, "\n");
}

function normalizeWhitespace(text: string): string {
  return text.replace(/\s+/g, " ").trim();
}

function repairJsonLdString(raw: string): string {
  return raw.replace(
    /"description"\s*:\s*"([\s\S]*?)"(\s*,|\s*})/,
    (_match, body: string, suffix: string) => {
      const cleaned = body.replace(/[\r\n]+/g, " ").replace(/\s+/g, " ").trim();
      return `"description": ${JSON.stringify(cleaned)}${suffix}`;
    },
  );
}

function parseJsonLdScript(raw: string): unknown | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  try {
    return JSON.parse(trimmed);
  } catch {
    try {
      return JSON.parse(repairJsonLdString(trimmed));
    } catch {
      return null;
    }
  }
}

function flattenJsonLd(node: unknown): unknown[] {
  if (!node) return [];
  if (Array.isArray(node)) return node.flatMap(flattenJsonLd);
  if (typeof node === "object" && node !== null && "@graph" in node) {
    const graph = (node as Record<string, unknown>)["@graph"];
    return flattenJsonLd(graph);
  }
  return [node];
}

function extractInlineSpecs(html: string): { label: string; value: string }[] {
  const decoded = decodeHtmlEntities(html);
  const specs: { label: string; value: string }[] = [];
  const seen = new Set<string>();

  const tdPattern =
    /([A-Za-z][A-Za-z0-9 /()°\-]{2,60}?)\s*<\/td>\s*<td[^>]*>\s*([^<]{1,200})/gi;

  let match: RegExpExecArray | null;
  while ((match = tdPattern.exec(decoded)) !== null) {
    const label = normalizeWhitespace(match[1]);
    const value = normalizeWhitespace(match[2]);
    if (label.length < 3 || value.length < 1) continue;
    if (/^(width|height|style|class|td|tr)$/i.test(label)) continue;
    if (/[{}]|class=|v-if|v-text|@click/i.test(value)) continue;
    const key = `${label}::${value}`;
    if (seen.has(key)) continue;
    seen.add(key);
    specs.push({ label, value });
  }

  const dimMatch = decoded.match(
    /Dimensions?\s*(?:\([^)]+\))?\s*<\/td>[\s\S]{0,120}?(\d+(?:\.\d+)?\s*mm?\s*[*x×]\s*\d+(?:\.\d+)?\s*mm?\s*[*x×]\s*\d+(?:\.\d+)?\s*mm?)/i,
  );
  if (dimMatch) {
    const key = `Dimensions::${dimMatch[1]}`;
    if (!seen.has(key)) {
      seen.add(key);
      specs.push({ label: "Dimensions (W x D x H)", value: normalizeWhitespace(dimMatch[1]) });
    }
  }

  return specs.slice(0, 80);
}

function extractTables($: cheerio.CheerioAPI): ParsedPageContent["spec_tables"] {
  const tables: ParsedPageContent["spec_tables"] = [];

  $("table").each((_, table) => {
    const rows: { label: string; value: string }[] = [];
    let heading: string | undefined;

    const caption = $(table).find("caption").first().text();
    const prevHeading = $(table).prevAll("h1,h2,h3,h4").first().text();
    heading = normalizeWhitespace(caption || prevHeading) || undefined;

    $(table)
      .find("tr")
      .each((__, row) => {
        const cells = $(row)
          .find("th,td")
          .map((__, cell) => normalizeWhitespace($(cell).text()))
          .get()
          .filter(Boolean);

        if (cells.length === 2) {
          rows.push({ label: cells[0], value: cells[1] });
        } else if (cells.length >= 3 && cells[0].toLowerCase() === "property") {
          return;
        } else if (cells.length >= 2) {
          const label = cells[0];
          const value = cells.slice(1).join(" · ");
          if (label.toLowerCase() !== "property" && label.toLowerCase() !== "description") {
            rows.push({ label, value });
          }
        }
      });

    if (rows.length > 0) {
      tables.push({ heading, rows: rows.slice(0, 80) });
    }
  });

  return tables.slice(0, 25);
}

function extractDefinitionLists($: cheerio.CheerioAPI): { label: string; value: string }[] {
  const pairs: { label: string; value: string }[] = [];
  $("dl").each((_, dl) => {
    $(dl)
      .find("dt")
      .each((__, dt) => {
        const label = normalizeWhitespace($(dt).text());
        const value = normalizeWhitespace($(dt).next("dd").text());
        if (label && value) pairs.push({ label, value });
      });
  });
  return pairs.slice(0, 60);
}

export function parsePageContent(html: string, title: string): ParsedPageContent {
  const $ = cheerio.load(html);

  const json_ld: unknown[] = [];
  $('script[type="application/ld+json"]').each((_, el) => {
    const raw = $(el).html();
    if (!raw) return;
    const parsed = parseJsonLdScript(raw);
    if (parsed) json_ld.push(...flattenJsonLd(parsed));
  });

  const meta_description =
    $('meta[name="description"]').attr("content")?.trim() ||
    $('meta[property="og:description"]').attr("content")?.trim();

  return {
    title,
    meta_description,
    json_ld,
    spec_tables: extractTables($),
    definition_lists: extractDefinitionLists($),
    inline_specs: extractInlineSpecs(html),
  };
}

function formatSpecRows(rows: { label: string; value: string }[]): string {
  return rows.map((r) => `- ${r.label}: ${r.value}`).join("\n");
}

export function formatParsedContentForPrompt(parsed: ParsedPageContent): string {
  const sections: string[] = [`Page title: ${parsed.title}`];

  if (parsed.meta_description) {
    sections.push(`Meta description: ${parsed.meta_description}`);
  }

  if (parsed.json_ld.length > 0) {
    sections.push(
      "Structured data (JSON-LD):\n" +
        parsed.json_ld
          .slice(0, 5)
          .map((item) => JSON.stringify(item, null, 2).slice(0, 8000))
          .join("\n---\n"),
    );
  }

  if (parsed.spec_tables.length > 0) {
    sections.push(
      "Specification tables:\n" +
        parsed.spec_tables
          .map((t) => {
            const head = t.heading ? `### ${t.heading}\n` : "";
            return head + formatSpecRows(t.rows);
          })
          .join("\n\n"),
    );
  }

  if (parsed.definition_lists.length > 0) {
    sections.push("Definition lists:\n" + formatSpecRows(parsed.definition_lists));
  }

  if (parsed.inline_specs.length > 0) {
    sections.push(
      "Additional specs from page markup:\n" + formatSpecRows(parsed.inline_specs.slice(0, 80)),
    );
  }

  return sections.join("\n\n");
}
