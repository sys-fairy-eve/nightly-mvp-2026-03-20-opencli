import type { SiteAdapter, AdapterCommand, CommandResult } from "../types";
import { runCommand as runSelectorCommand } from "../engine";

/**
 * Reddit adapter — uses Reddit's public JSON API instead of scraping.
 * Append .json to any Reddit URL to get structured data.
 */
export const reddit: SiteAdapter = {
  name: "reddit",
  description: "Reddit — front page of the internet (via JSON API)",
  baseUrl: "https://www.reddit.com",
  commands: [
    {
      name: "hot",
      description: "Hot posts from a subreddit",
      path: "/r/{subreddit}/hot.json",
      args: [
        { name: "subreddit", description: "Subreddit name", required: true },
      ],
      selectors: { container: "", fields: {} }, // unused — custom handler
      format: "list",
    },
    {
      name: "frontpage",
      description: "Reddit front page",
      path: "/.json",
      selectors: { container: "", fields: {} },
      format: "list",
    },
    {
      name: "search",
      description: "Search Reddit",
      path: "/search.json",
      args: [
        { name: "query", description: "Search query", required: true },
      ],
      params: { q: "{query}", type: "link", sort: "relevance" },
      selectors: { container: "", fields: {} },
      format: "list",
    },
  ],
};

/** Custom runner for Reddit — fetches JSON API directly instead of scraping */
export async function runRedditCommand(
  command: AdapterCommand,
  args: Record<string, string>,
  limit?: number
): Promise<CommandResult> {
  const start = Date.now();
  let path = command.path.replace(/\{(\w+)\}/g, (_, key) => args[key] || "");

  const url = new URL(path, "https://www.reddit.com");
  url.searchParams.set("limit", String(limit || 25));
  if (command.params) {
    for (const [k, v] of Object.entries(command.params)) {
      const val = v.replace(/\{(\w+)\}/g, (_, key) => args[key] || v);
      url.searchParams.set(k, val);
    }
  }

  try {
    const res = await fetch(url.toString(), {
      headers: {
        "User-Agent": "OpenCLI-Web/0.1 (educational project)",
        "Accept": "application/json",
      },
    });

    if (!res.ok) {
      return {
        adapter: "reddit",
        command: command.name,
        timestamp: new Date().toISOString(),
        count: 0,
        data: [],
        error: `Reddit API returned ${res.status}: ${res.statusText}`,
        durationMs: Date.now() - start,
      };
    }

    const json: any = await res.json();
    const posts = (json.data?.children || []).map((child: any) => {
      const d = child.data;
      return {
        title: d.title,
        score: d.score,
        author: d.author,
        comments: d.num_comments,
        subreddit: d.subreddit_name_prefixed,
        url: d.url,
        permalink: `https://reddit.com${d.permalink}`,
      };
    });

    return {
      adapter: "reddit",
      command: command.name,
      timestamp: new Date().toISOString(),
      count: posts.length,
      data: posts.slice(0, limit || 25),
      durationMs: Date.now() - start,
    };
  } catch (err: any) {
    return {
      adapter: "reddit",
      command: command.name,
      timestamp: new Date().toISOString(),
      count: 0,
      data: [],
      error: err.message || String(err),
      durationMs: Date.now() - start,
    };
  }
}
