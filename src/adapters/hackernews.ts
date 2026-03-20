import type { SiteAdapter } from "../types";

export const hackernews: SiteAdapter = {
  name: "hackernews",
  description: "Hacker News — tech news and discussion",
  baseUrl: "https://news.ycombinator.com",
  commands: [
    {
      name: "top",
      description: "Top stories on Hacker News",
      path: "/",
      selectors: {
        container: ".athing",
        fields: {
          rank: {
            selector: ".rank",
            extract: "text",
            transform: "trim",
          },
          title: {
            selector: ".titleline > a",
            extract: "text",
            transform: "trim",
          },
          url: {
            selector: ".titleline > a",
            extract: "href",
          },
          site: {
            selector: ".sitebit a",
            extract: "text",
            transform: "trim",
          },
        },
      },
      format: "list",
    },
    {
      name: "new",
      description: "Newest stories",
      path: "/newest",
      selectors: {
        container: ".athing",
        fields: {
          rank: {
            selector: ".rank",
            extract: "text",
            transform: "trim",
          },
          title: {
            selector: ".titleline > a",
            extract: "text",
            transform: "trim",
          },
          url: {
            selector: ".titleline > a",
            extract: "href",
          },
        },
      },
      format: "list",
    },
    {
      name: "best",
      description: "Best stories",
      path: "/best",
      selectors: {
        container: ".athing",
        fields: {
          rank: {
            selector: ".rank",
            extract: "text",
            transform: "trim",
          },
          title: {
            selector: ".titleline > a",
            extract: "text",
            transform: "trim",
          },
          url: {
            selector: ".titleline > a",
            extract: "href",
          },
        },
      },
      format: "list",
    },
  ],
};
