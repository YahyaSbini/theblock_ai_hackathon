"use node";

const API_BASE = "https://api.context.dev/v1";

/** Roughly 1,500 tokens of context handed back to the model. */
const MAX_CHARS = 6000;

function clip(text: string): string {
  if (text.length <= MAX_CHARS) return text;
  return `${text.slice(0, MAX_CHARS)}\n…(trimmed)`;
}

function apiKey(): string {
  const key = process.env.CONTEXT_DEV_API_KEY;
  if (!key) throw new Error("CONTEXT_DEV_API_KEY is not set");
  return key;
}

interface ScrapeResponse {
  success?: boolean;
  markdown?: string;
  message?: string;
}

interface SearchResponse {
  results?: {
    url: string;
    title: string;
    description?: string;
  }[];
  message?: string;
}

/** Scrapes a page into LLM-friendly Markdown via Context.dev. */
export async function readWebpage(
  url: string,
  signal?: AbortSignal,
): Promise<string> {
  const endpoint = new URL(`${API_BASE}/web/scrape/markdown`);
  endpoint.searchParams.set("url", url);

  const response = await fetch(endpoint, {
    headers: { Authorization: `Bearer ${apiKey()}` },
    signal,
  });
  const data = (await response.json()) as ScrapeResponse;

  if (!response.ok || !data.markdown) {
    return `Could not read that page (${data.message ?? response.status}).`;
  }
  return clip(data.markdown);
}

/** Runs a web search via Context.dev and returns a compact result list. */
export async function searchWeb(
  query: string,
  signal?: AbortSignal,
): Promise<string> {
  const response = await fetch(`${API_BASE}/web/search`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey()}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ query, numResults: 10 }),
    signal,
  });
  const data = (await response.json()) as SearchResponse;

  if (!response.ok || !data.results?.length) {
    return `No search results (${data.message ?? response.status}).`;
  }
  return clip(
    data.results
      .slice(0, 5)
      .map(
        (r, i) =>
          `${i + 1}. ${r.title}\n   ${r.description ?? ""}\n   ${r.url}`,
      )
      .join("\n"),
  );
}
