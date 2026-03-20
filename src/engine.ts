import { chromium, Browser, Page } from "playwright";
import type { SiteAdapter, AdapterCommand, CommandResult, FieldSelector } from "./types";

let browser: Browser | null = null;

async function getBrowser(): Promise<Browser> {
  if (!browser || !browser.isConnected()) {
    browser = await chromium.launch({
      headless: true,
      args: ["--no-sandbox", "--disable-setuid-sandbox"],
    });
  }
  return browser;
}

export async function closeBrowser(): Promise<void> {
  if (browser) {
    await browser.close();
    browser = null;
  }
}

function interpolatePath(path: string, args: Record<string, string>): string {
  return path.replace(/\{(\w+)\}/g, (_, key) => args[key] || "");
}

function buildUrl(adapter: SiteAdapter, command: AdapterCommand, args: Record<string, string>): string {
  const path = interpolatePath(command.path, args);
  const url = new URL(path, adapter.baseUrl);
  if (command.params) {
    for (const [k, v] of Object.entries(command.params)) {
      const val = v.replace(/\{(\w+)\}/g, (_, key) => args[key] || v);
      url.searchParams.set(k, val);
    }
  }
  return url.toString();
}

async function extractField(el: any, field: FieldSelector): Promise<unknown> {
  try {
    const target = await el.$(field.selector);
    if (!target) return null;

    let value: string | null = null;
    switch (field.extract) {
      case "text":
        value = await target.textContent();
        break;
      case "href":
        value = await target.getAttribute("href");
        break;
      case "src":
        value = await target.getAttribute("src");
        break;
      case "attr":
        value = field.attribute ? await target.getAttribute(field.attribute) : null;
        break;
    }

    if (value === null) return null;

    switch (field.transform) {
      case "trim":
        return value.trim();
      case "number":
        return parseFloat(value.replace(/[^0-9.-]/g, "")) || 0;
      case "url":
        return value.startsWith("http") ? value : null;
      default:
        return value.trim();
    }
  } catch {
    return null;
  }
}

export async function runCommand(
  adapter: SiteAdapter,
  command: AdapterCommand,
  args: Record<string, string> = {},
  limit?: number
): Promise<CommandResult> {
  const start = Date.now();
  const url = buildUrl(adapter, command, args);

  const b = await getBrowser();
  const page: Page = await b.newPage();

  try {
    // Set a reasonable user agent
    await page.setExtraHTTPHeaders({
      "Accept-Language": "en-US,en;q=0.9",
    });

    await page.goto(url, { waitUntil: "domcontentloaded", timeout: 15000 });

    // Wait for the container selector to appear
    try {
      await page.waitForSelector(command.selectors.container, { timeout: 8000 });
    } catch {
      // Container not found — might be empty or page structure changed
    }

    // Extract data
    const containers = await page.$$(command.selectors.container);
    const maxItems = limit || 30;
    const items: Record<string, unknown>[] = [];

    for (const container of containers.slice(0, maxItems)) {
      const row: Record<string, unknown> = {};
      for (const [fieldName, fieldDef] of Object.entries(command.selectors.fields)) {
        row[fieldName] = await extractField(container, fieldDef);
      }
      items.push(row);
    }

    return {
      adapter: adapter.name,
      command: command.name,
      timestamp: new Date().toISOString(),
      count: items.length,
      data: items,
      durationMs: Date.now() - start,
    };
  } catch (err: any) {
    return {
      adapter: adapter.name,
      command: command.name,
      timestamp: new Date().toISOString(),
      count: 0,
      data: [],
      error: err.message || String(err),
      durationMs: Date.now() - start,
    };
  } finally {
    await page.close();
  }
}
