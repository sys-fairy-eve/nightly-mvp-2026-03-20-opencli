import express from "express";
import cors from "cors";
import path from "path";
import { getAllAdapters, getAdapter, registerAdapter, removeAdapter } from "./adapters";
import { runCommand, closeBrowser } from "./engine";
import { runRedditCommand } from "./adapters/reddit";
import type { SiteAdapter, RunCommandRequest } from "./types";

const app = express();
const PORT = process.env.PORT || 3456;

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, "../public")));

/** List all available adapters and their commands */
app.get("/api/adapters", (_req, res) => {
  const adapters = getAllAdapters();
  const result = Object.values(adapters).map((a) => ({
    name: a.name,
    description: a.description,
    baseUrl: a.baseUrl,
    commands: a.commands.map((c) => ({
      name: c.name,
      description: c.description,
      args: c.args || [],
      format: c.format || "list",
    })),
  }));
  res.json(result);
});

/** Get a specific adapter's full definition */
app.get("/api/adapters/:name", (req, res) => {
  const adapter = getAdapter(req.params.name);
  if (!adapter) return res.status(404).json({ error: `Adapter "${req.params.name}" not found` });
  res.json(adapter);
});

/** Register a custom adapter */
app.post("/api/adapters", (req, res) => {
  try {
    const adapter: SiteAdapter = req.body;
    if (!adapter.name || !adapter.commands?.length) {
      return res.status(400).json({ error: "Adapter must have name and at least one command" });
    }
    registerAdapter(adapter);
    res.json({ status: "ok", message: `Adapter "${adapter.name}" registered` });
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

/** Delete a custom adapter */
app.delete("/api/adapters/:name", (req, res) => {
  const removed = removeAdapter(req.params.name);
  if (!removed) return res.status(404).json({ error: `Custom adapter "${req.params.name}" not found` });
  res.json({ status: "ok", message: `Adapter "${req.params.name}" removed` });
});

/** Run a command */
app.post("/api/run", async (req, res) => {
  const { adapter: adapterName, command: commandName, args, limit }: RunCommandRequest = req.body;

  if (!adapterName || !commandName) {
    return res.status(400).json({ error: "adapter and command are required" });
  }

  const adapter = getAdapter(adapterName);
  if (!adapter) return res.status(404).json({ error: `Adapter "${adapterName}" not found` });

  const command = adapter.commands.find((c) => c.name === commandName);
  if (!command) return res.status(404).json({ error: `Command "${commandName}" not found in adapter "${adapterName}"` });

  // Validate required args
  const missingArgs = (command.args || [])
    .filter((a) => a.required && !args?.[a.name])
    .map((a) => a.name);
  if (missingArgs.length > 0) {
    return res.status(400).json({ error: `Missing required arguments: ${missingArgs.join(", ")}` });
  }

  // Fill defaults
  const finalArgs: Record<string, string> = { ...args };
  for (const arg of command.args || []) {
    if (!finalArgs[arg.name] && arg.default) {
      finalArgs[arg.name] = arg.default;
    }
  }

  try {
    // Reddit uses JSON API, not Playwright scraping
    const result = adapterName === "reddit"
      ? await runRedditCommand(command, finalArgs, limit)
      : await runCommand(adapter, command, finalArgs, limit);
    commandHistory.push(result);
    if (commandHistory.length > 100) commandHistory.shift();
    res.json(result);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

/** Command history (in-memory for MVP) */
const commandHistory: any[] = [];

app.get("/api/history", (_req, res) => {
  res.json(commandHistory.slice(-50));
});

// Graceful shutdown
process.on("SIGINT", async () => {
  await closeBrowser();
  process.exit(0);
});

process.on("SIGTERM", async () => {
  await closeBrowser();
  process.exit(0);
});

app.listen(Number(PORT), "0.0.0.0", () => {
  console.log(`🖥️  OpenCLI Web running at http://0.0.0.0:${PORT}`);
  console.log(`📡 API at http://localhost:${PORT}/api/adapters`);
});
