import type { SiteAdapter } from "../types";

export const bbc: SiteAdapter = {
  name: "bbc",
  description: "BBC News — world news and headlines",
  baseUrl: "https://www.bbc.com",
  commands: [
    {
      name: "news",
      description: "Top news headlines",
      path: "/news",
      selectors: {
        container: "[data-testid='card-headline']",
        fields: {
          title: {
            selector: "h2, span",
            extract: "text",
            transform: "trim",
          },
        },
      },
      format: "list",
    },
    {
      name: "sport",
      description: "Top sports headlines",
      path: "/sport",
      selectors: {
        container: "[data-testid='card-headline']",
        fields: {
          title: {
            selector: "h2, span",
            extract: "text",
            transform: "trim",
          },
        },
      },
      format: "list",
    },
  ],
};
