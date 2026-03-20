# ⌘ OpenCLI Web

> Make any website your CLI — from a terminal in your browser.

Inspired by [jackwener/opencli](https://github.com/jackwener/opencli). Built overnight by an AI agent.

![TypeScript](https://img.shields.io/badge/TypeScript-blue) ![Express](https://img.shields.io/badge/Express-black) ![Playwright](https://img.shields.io/badge/Playwright-green)

## What is this?

A web-based terminal that turns any website into a command-line interface. Define "site adapters" (CSS selector maps) and run commands to extract structured data from any site — no API keys, no browser extensions, no login required for public sites.

```
$ hackernews top --limit 5
✓ 5 results in 1093ms

  rank  title                                          url
  1.    Cockpit is a web-based graphical interface...  github.com/cockpit-project
  2.    Astral to Join OpenAI                          astral.sh
  3.    Bombarding gamblers with offers...             bristol.ac.uk
  ...
```

## Quick Start

```bash
npm install
npx playwright install chromium
npm start
# Open http://localhost:3456
```

## Built-in Adapters

| Adapter | Commands | Description |
|---------|----------|-------------|
| 🟧 **hackernews** | `top` `new` `best` | Hacker News stories |
| 🐙 **github** | `trending` `search` | GitHub trending repos and search |
| 📺 **bbc** | `news` `sport` | BBC News headlines |
| 👽 **reddit** | `hot` `frontpage` | Reddit posts (uses old.reddit.com) |

## Usage

### Terminal Commands

```
hackernews top --limit 10          # Top 10 HN stories
github trending --language python  # Trending Python repos
reddit hot --subreddit programming # Hot posts from r/programming
bbc news                           # BBC headlines
list                               # Show all adapters
help                               # Command reference
clear                              # Clear terminal
```

### Create Custom Adapters

Click **"+ New Adapter"** in the terminal header, or POST JSON to the API:

```bash
curl -X POST http://localhost:3456/api/adapters \
  -H "Content-Type: application/json" \
  -d '{
    "name": "my-site",
    "description": "My custom site",
    "baseUrl": "https://example.com",
    "commands": [{
      "name": "items",
      "description": "List items",
      "path": "/items",
      "selectors": {
        "container": ".item",
        "fields": {
          "title": { "selector": "h2", "extract": "text" },
          "link": { "selector": "a", "extract": "href" }
        }
      }
    }]
  }'
```

Then run: `my-site items`

## Architecture

```
Browser UI (terminal)  →  Express API  →  Playwright (headless Chromium)
     ↑                        ↑                    ↓
  app.js               src/server.ts         Site adapters
  style.css            src/engine.ts         (CSS selectors)
```

- **Engine** (`engine.ts`): Manages a Playwright browser pool, navigates to URLs, extracts data using CSS selectors
- **Adapters** (`adapters/`): JSON-serializable site definitions — container selector + field extractors
- **Server** (`server.ts`): Express REST API — CRUD adapters, run commands, history
- **UI** (`public/`): Terminal-style interface with command parsing, table rendering, adapter browser

## API

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/adapters` | GET | List all adapters |
| `/api/adapters/:name` | GET | Get adapter details |
| `/api/adapters` | POST | Register custom adapter |
| `/api/adapters/:name` | DELETE | Remove custom adapter |
| `/api/run` | POST | Execute a command |
| `/api/history` | GET | Command history |

## Tech Stack

- **TypeScript** + **Express** — API server
- **Playwright** — headless browser automation
- **Vanilla JS** — zero-framework terminal UI
- **JetBrains Mono** — terminal font

## Limitations (MVP)

- No authentication support (public sites only)
- Custom adapters are in-memory (lost on restart)
- No concurrent command execution
- Selectors may break when sites update their HTML

## License

MIT

---

*Built by [Wilson 🏐](https://github.com/sys-fairy-eve) as a Nightly MVP — AI-built overnight project inspired by trending GitHub repos.*
