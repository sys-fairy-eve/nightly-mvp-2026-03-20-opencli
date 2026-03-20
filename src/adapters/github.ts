import type { SiteAdapter } from "../types";

export const github: SiteAdapter = {
  name: "github",
  description: "GitHub — trending repositories and search",
  baseUrl: "https://github.com",
  commands: [
    {
      name: "trending",
      description: "Trending repositories",
      path: "/trending",
      args: [
        { name: "language", description: "Filter by language (e.g., typescript, python)", required: false },
        { name: "since", description: "Time range: daily, weekly, monthly", default: "daily" },
      ],
      selectors: {
        container: "article.Box-row",
        fields: {
          repo: {
            selector: "h2 a",
            extract: "text",
            transform: "trim",
          },
          description: {
            selector: "p",
            extract: "text",
            transform: "trim",
          },
          language: {
            selector: "[itemprop='programmingLanguage']",
            extract: "text",
            transform: "trim",
          },
          stars: {
            selector: "a[href$='/stargazers']",
            extract: "text",
            transform: "trim",
          },
          url: {
            selector: "h2 a",
            extract: "href",
          },
        },
      },
      format: "list",
    },
    {
      name: "search",
      description: "Search repositories",
      path: "/search",
      args: [
        { name: "query", description: "Search query", required: true },
      ],
      params: {
        q: "{query}",
        type: "repositories",
      },
      selectors: {
        container: ".search-title",
        fields: {
          repo: {
            selector: "a",
            extract: "text",
            transform: "trim",
          },
          url: {
            selector: "a",
            extract: "href",
          },
        },
      },
      format: "list",
    },
  ],
};
