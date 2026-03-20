import type { SiteAdapter } from "../types";

export const reddit: SiteAdapter = {
  name: "reddit",
  description: "Reddit — front page of the internet",
  baseUrl: "https://old.reddit.com",
  commands: [
    {
      name: "hot",
      description: "Hot posts from a subreddit",
      path: "/r/{subreddit}",
      args: [
        { name: "subreddit", description: "Subreddit name", required: true },
      ],
      selectors: {
        container: ".thing.link",
        fields: {
          title: {
            selector: "a.title",
            extract: "text",
            transform: "trim",
          },
          score: {
            selector: ".score.unvoted",
            extract: "text",
            transform: "trim",
          },
          author: {
            selector: ".author",
            extract: "text",
            transform: "trim",
          },
          comments: {
            selector: ".comments",
            extract: "text",
            transform: "trim",
          },
          url: {
            selector: "a.title",
            extract: "href",
          },
        },
      },
      format: "list",
    },
    {
      name: "frontpage",
      description: "Reddit front page",
      path: "/",
      selectors: {
        container: ".thing.link",
        fields: {
          title: {
            selector: "a.title",
            extract: "text",
            transform: "trim",
          },
          score: {
            selector: ".score.unvoted",
            extract: "text",
            transform: "trim",
          },
          subreddit: {
            selector: ".subreddit",
            extract: "text",
            transform: "trim",
          },
          url: {
            selector: "a.title",
            extract: "href",
          },
        },
      },
      format: "list",
    },
  ],
};
