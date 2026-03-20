import type { SiteAdapter } from "../types";
import { hackernews } from "./hackernews";
import { github } from "./github";
import { bbc } from "./bbc";
import { reddit } from "./reddit";

/** All built-in site adapters */
export const builtinAdapters: Record<string, SiteAdapter> = {
  hackernews,
  github,
  bbc,
  reddit,
};

/** Custom adapters loaded at runtime */
const customAdapters: Record<string, SiteAdapter> = {};

export function getAllAdapters(): Record<string, SiteAdapter> {
  return { ...builtinAdapters, ...customAdapters };
}

export function getAdapter(name: string): SiteAdapter | undefined {
  return builtinAdapters[name] || customAdapters[name];
}

export function registerAdapter(adapter: SiteAdapter): void {
  customAdapters[adapter.name] = adapter;
}

export function removeAdapter(name: string): boolean {
  if (customAdapters[name]) {
    delete customAdapters[name];
    return true;
  }
  return false;
}
