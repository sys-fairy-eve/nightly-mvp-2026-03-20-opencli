const API = window.location.pathname.replace(/\/$/, '');
const output = document.getElementById("terminal-output");
const input = document.getElementById("terminal-input");
const adapterList = document.getElementById("adapter-list");

let adapters = [];
let lastResult = null;
let resultFormat = "table"; // "table" | "json"
let commandHistory = [];
let historyIndex = -1;

const ADAPTER_ICONS = {
  hackernews: "🟧",
  github: "🐙",
  bbc: "📺",
  reddit: "👽",
};

// ── Boot ──────────────────────────────────────────
async function boot() {
  printSystem("OpenCLI Web v0.1.0 — Make any website your CLI");
  printSystem('Type "help" for available commands, or try a quick command from the sidebar.');
  printSystem("");
  await loadAdapters();
}

async function loadAdapters() {
  try {
    const res = await fetch(`${API}/api/adapters`);
    adapters = await res.json();
    renderAdapterList();
  } catch (err) {
    printError("Failed to load adapters: " + err.message);
  }
}

function renderAdapterList() {
  adapterList.innerHTML = "";
  for (const a of adapters) {
    const li = document.createElement("li");
    li.onclick = () => showAdapterHelp(a.name);
    li.innerHTML = `
      <span class="adapter-icon">${ADAPTER_ICONS[a.name] || "🌐"}</span>
      <span class="adapter-name">${a.name}</span>
      <span class="adapter-cmds">${a.commands.length} cmds</span>
    `;
    adapterList.appendChild(li);
  }
}

// ── Output helpers ────────────────────────────────
function printLine(text, cls = "result") {
  const div = document.createElement("div");
  div.className = `output-line ${cls}`;
  if (cls === "result" && text.includes("<")) {
    div.innerHTML = text;
  } else {
    div.textContent = text;
  }
  output.appendChild(div);
  output.scrollTop = output.scrollHeight;
}

function printCommand(text) { printLine(text, "command"); }
function printInfo(text) { printLine(text, "info"); }
function printError(text) { printLine(text, "error"); }
function printSystem(text) { printLine(text, "system"); }
function printDim(text) { printLine(text, "dim"); }

function printTable(data, fields) {
  if (!data.length) {
    printDim("  (no results)");
    return;
  }

  const keys = fields || Object.keys(data[0]);
  const widths = {};

  // Calculate column widths
  for (const k of keys) {
    widths[k] = Math.max(k.length, ...data.map((r) => String(r[k] || "").length));
    widths[k] = Math.min(widths[k], 60); // cap
  }

  // Build HTML table
  let html = '<table class="result-table"><thead><tr>';
  for (const k of keys) {
    html += `<th>${escapeHtml(k)}</th>`;
  }
  html += "</tr></thead><tbody>";

  for (const row of data) {
    html += "<tr>";
    for (const k of keys) {
      let val = row[k] ?? "";
      val = String(val);
      // Make URLs clickable
      if (val.startsWith("http")) {
        html += `<td><a href="${escapeHtml(val)}" target="_blank" rel="noopener">${escapeHtml(truncate(val, 50))}</a></td>`;
      } else {
        html += `<td>${escapeHtml(truncate(val, 60))}</td>`;
      }
    }
    html += "</tr>";
  }
  html += "</tbody></table>";

  const div = document.createElement("div");
  div.className = "output-line result";
  div.innerHTML = html;
  output.appendChild(div);
  output.scrollTop = output.scrollHeight;
}

function escapeHtml(s) {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

function truncate(s, max) {
  return s.length > max ? s.slice(0, max - 1) + "…" : s;
}

// ── Command parsing ───────────────────────────────
function parseCommand(raw) {
  const parts = raw.trim().split(/\s+/);
  const positional = [];
  const flags = {};

  let i = 0;
  while (i < parts.length) {
    if (parts[i].startsWith("--")) {
      const key = parts[i].slice(2);
      const val = parts[i + 1] && !parts[i + 1].startsWith("--") ? parts[++i] : "true";
      flags[key] = val;
    } else {
      positional.push(parts[i]);
    }
    i++;
  }

  return { positional, flags };
}

// ── Command execution ─────────────────────────────
async function executeCommand(raw) {
  printCommand(raw);
  commandHistory.push(raw);
  historyIndex = commandHistory.length;

  const { positional, flags } = parseCommand(raw);
  const cmd = positional[0]?.toLowerCase();

  if (!cmd) return;

  // Built-in commands
  switch (cmd) {
    case "help":
      showHelp();
      return;
    case "list":
    case "ls":
      showList();
      return;
    case "clear":
    case "cls":
      output.innerHTML = "";
      return;
    case "history":
      commandHistory.forEach((c, i) => printDim(`  ${i + 1}  ${c}`));
      return;
  }

  // Adapter command: <adapter> <command> [--args]
  const adapterName = cmd;
  const commandName = positional[1];

  if (!commandName) {
    const adapter = adapters.find((a) => a.name === adapterName);
    if (adapter) {
      showAdapterHelp(adapterName);
    } else {
      printError(`Unknown command: "${cmd}". Type "help" for available commands.`);
    }
    return;
  }

  await runAdapterCommand(adapterName, commandName, flags);
}

async function runAdapterCommand(adapterName, commandName, args) {
  printInfo(`⏳ Running ${adapterName} ${commandName}...`);

  try {
    const res = await fetch(`${API}/api/run`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        adapter: adapterName,
        command: commandName,
        args,
        limit: args.limit ? parseInt(args.limit) : undefined,
      }),
    });

    const result = await res.json();

    if (result.error) {
      printError(`Error: ${result.error}`);
      return;
    }

    lastResult = result;
    printInfo(`✓ ${result.count} results in ${result.durationMs}ms`);

    if (result.data.length > 0) {
      printTable(result.data);
    } else {
      printDim("  (no results returned)");
    }

    // Show in side panel
    showResultsPanel(result);
  } catch (err) {
    printError(`Network error: ${err.message}`);
  }
}

// ── Help commands ─────────────────────────────────
function showHelp() {
  printInfo("Available commands:");
  printLine("");
  printDim("  help                    Show this help");
  printDim("  list                    List all adapters and commands");
  printDim("  clear                   Clear terminal");
  printDim("  history                 Show command history");
  printDim("  <adapter>               Show adapter details");
  printDim("  <adapter> <cmd> [args]  Run a command");
  printLine("");
  printInfo("Examples:");
  printDim("  hackernews top --limit 10");
  printDim("  github trending --language python");
  printDim("  reddit hot --subreddit programming");
  printDim("  bbc news");
  printLine("");
  printInfo("Flags:");
  printDim("  --limit N     Limit number of results");
  printDim("  --<arg> val   Pass named argument to command");
}

function showList() {
  printInfo(`${adapters.length} adapters loaded:\n`);
  for (const a of adapters) {
    const cmds = a.commands.map((c) => c.name).join(", ");
    printLine(`  ${ADAPTER_ICONS[a.name] || "🌐"} ${a.name}  →  ${cmds}`);
  }
}

function showAdapterHelp(name) {
  const adapter = adapters.find((a) => a.name === name);
  if (!adapter) {
    printError(`Adapter "${name}" not found`);
    return;
  }

  printInfo(`\n${ADAPTER_ICONS[name] || "🌐"} ${adapter.name} — ${adapter.description}\n`);
  for (const cmd of adapter.commands) {
    const argStr = (cmd.args || [])
      .map((a) => (a.required ? `<${a.name}>` : `[${a.name}]`))
      .join(" ");
    printLine(`  ${name} ${cmd.name} ${argStr}`);
    printDim(`    ${cmd.description}`);
    if (cmd.args?.length) {
      for (const arg of cmd.args) {
        const req = arg.required ? "(required)" : `(default: ${arg.default || "none"})`;
        printDim(`      --${arg.name}  ${arg.description} ${req}`);
      }
    }
  }
  printLine("");
}

// ── Quick commands ────────────────────────────────
window.runQuick = async function (adapter, command) {
  const raw = `${adapter} ${command}`;
  input.value = "";
  await executeCommand(raw);
};

// ── Results panel ─────────────────────────────────
function showResultsPanel(result) {
  const panel = document.getElementById("results-panel");
  const content = document.getElementById("results-content");
  panel.classList.remove("hidden");
  content.innerHTML = `<pre>${JSON.stringify(result, null, 2)}</pre>`;
}

window.closeResults = function () {
  document.getElementById("results-panel").classList.add("hidden");
};

window.copyResults = function () {
  if (lastResult) {
    navigator.clipboard.writeText(JSON.stringify(lastResult, null, 2));
    printSystem("Results copied to clipboard");
  }
};

window.toggleResultsFormat = function () {
  // Toggle between table and JSON in terminal
  resultFormat = resultFormat === "table" ? "json" : "table";
  printSystem(`Output format: ${resultFormat}`);
};

// ── Adapter editor ────────────────────────────────
window.toggleAdapterEditor = function () {
  const editor = document.getElementById("adapter-editor");
  const termOutput = document.getElementById("terminal-output");
  const termInput = document.getElementById("terminal-input-area");

  if (editor.classList.contains("hidden")) {
    editor.classList.remove("hidden");
    termOutput.style.display = "none";
    termInput.style.display = "none";
    // Pre-fill with template
    document.getElementById("adapter-json").value = JSON.stringify(
      {
        name: "my-site",
        description: "My custom site adapter",
        baseUrl: "https://example.com",
        commands: [
          {
            name: "list",
            description: "List items",
            path: "/items",
            selectors: {
              container: ".item",
              fields: {
                title: { selector: "h2", extract: "text" },
                link: { selector: "a", extract: "href" },
              },
            },
          },
        ],
      },
      null,
      2
    );
  } else {
    editor.classList.add("hidden");
    termOutput.style.display = "";
    termInput.style.display = "";
  }
};

window.registerCustomAdapter = async function () {
  const json = document.getElementById("adapter-json").value;
  try {
    const adapter = JSON.parse(json);
    const res = await fetch(`${API}/api/adapters`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(adapter),
    });
    const result = await res.json();
    if (result.error) {
      printError(result.error);
    } else {
      printInfo(`✓ Adapter "${adapter.name}" registered`);
      await loadAdapters();
      toggleAdapterEditor();
    }
  } catch (err) {
    printError(`Invalid JSON: ${err.message}`);
  }
};

// ── Input handling ────────────────────────────────
input.addEventListener("keydown", async (e) => {
  if (e.key === "Enter") {
    const raw = input.value.trim();
    input.value = "";
    if (raw) await executeCommand(raw);
  } else if (e.key === "ArrowUp") {
    e.preventDefault();
    if (historyIndex > 0) {
      historyIndex--;
      input.value = commandHistory[historyIndex];
    }
  } else if (e.key === "ArrowDown") {
    e.preventDefault();
    if (historyIndex < commandHistory.length - 1) {
      historyIndex++;
      input.value = commandHistory[historyIndex];
    } else {
      historyIndex = commandHistory.length;
      input.value = "";
    }
  } else if (e.key === "Tab") {
    e.preventDefault();
    // Simple tab completion for adapter names
    const val = input.value.trim().toLowerCase();
    const match = adapters.find((a) => a.name.startsWith(val));
    if (match && val.length > 0) {
      input.value = match.name + " ";
    }
  }
});

// Focus input on click anywhere in terminal
document.getElementById("terminal-area").addEventListener("click", (e) => {
  if (e.target === output || e.target.closest("#terminal-output")) {
    // Don't focus if clicking a link in results
    if (e.target.tagName !== "A") {
      input.focus();
    }
  }
});

// ── Boot ──────────────────────────────────────────
boot();
