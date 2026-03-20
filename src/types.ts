/** Site adapter definition — describes how to extract data from a website */
export interface SiteAdapter {
  name: string;
  description: string;
  baseUrl: string;
  commands: AdapterCommand[];
}

export interface AdapterCommand {
  name: string;
  description: string;
  /** URL path to navigate to (supports {param} interpolation) */
  path: string;
  /** Optional query params to append */
  params?: Record<string, string>;
  /** CSS selectors for data extraction */
  selectors: SelectorMap;
  /** Output format hint */
  format?: "list" | "single" | "table";
  /** Arguments the command accepts */
  args?: CommandArg[];
}

export interface CommandArg {
  name: string;
  description: string;
  required?: boolean;
  default?: string;
}

export interface SelectorMap {
  /** Container selector — each match is one "row" of output */
  container: string;
  /** Fields to extract from each container match */
  fields: Record<string, FieldSelector>;
}

export interface FieldSelector {
  /** CSS selector relative to container */
  selector: string;
  /** What to extract: text content, attribute, or href */
  extract: "text" | "href" | "src" | "attr";
  /** Attribute name when extract is "attr" */
  attribute?: string;
  /** Optional transform */
  transform?: "trim" | "number" | "url";
}

/** Result of running a command */
export interface CommandResult {
  adapter: string;
  command: string;
  timestamp: string;
  count: number;
  data: Record<string, unknown>[];
  error?: string;
  durationMs: number;
}

/** API request to run a command */
export interface RunCommandRequest {
  adapter: string;
  command: string;
  args?: Record<string, string>;
  limit?: number;
  format?: "json" | "table" | "yaml";
}
