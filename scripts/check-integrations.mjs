import { readFileSync } from "fs";
import { join, dirname } from "path";
import { fileURLToPath } from "url";
import { createClient } from "@clickhouse/client";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");

function loadEnv(filePath) {
  const vars = {};
  try {
    const content = readFileSync(filePath, "utf-8");
    for (const line of content.split("\n")) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith("#")) continue;
      const eq = trimmed.indexOf("=");
      if (eq === -1) continue;
      vars[trimmed.slice(0, eq).trim()] = trimmed.slice(eq + 1).trim();
    }
  } catch {
    // missing file
  }
  return vars;
}

const sentryEnv = loadEnv(join(root, "pr-sentry/.env"));
const lensEnv = loadEnv(join(root, "cortexlens/.env.local"));
const env = { ...lensEnv, ...sentryEnv };

const results = [];

async function check(name, fn) {
  try {
    await fn();
    results.push({ name, status: "ok" });
  } catch (err) {
    results.push({ name, status: "fail", error: err instanceof Error ? err.message : String(err) });
  }
}

await check("Anthropic API", async () => {
  if (!env.ANTHROPIC_API_KEY) throw new Error("Not configured");
  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "x-api-key": env.ANTHROPIC_API_KEY,
      "anthropic-version": "2023-06-01",
      "content-type": "application/json",
    },
    body: JSON.stringify({
      model: "claude-sonnet-4-20250514",
      max_tokens: 16,
      messages: [{ role: "user", content: "Reply with only: ok" }],
    }),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}: ${(await res.text()).slice(0, 120)}`);
});

await check("GitHub token", async () => {
  if (!env.GITHUB_TOKEN) throw new Error("Not configured");
  const res = await fetch("https://api.github.com/user", {
    headers: { Authorization: `Bearer ${env.GITHUB_TOKEN}`, "User-Agent": "CortexLens-HealthCheck" },
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const user = await res.json();
  if (!user.login) throw new Error("Invalid response");
});

await check("Slack webhook", async () => {
  if (!env.SLACK_WEBHOOK_URL) throw new Error("Not configured");
  const res = await fetch(env.SLACK_WEBHOOK_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ text: "CortexLens integration check — you can ignore this." }),
  });
  if (!res.ok && res.status !== 200) throw new Error(`HTTP ${res.status}: ${await res.text()}`);
});

await check("ClickHouse", async () => {
  if (!env.CLICKHOUSE_URL) throw new Error("Not configured (using local JSON fallback)");
  const client = createClient({
    url: env.CLICKHOUSE_URL,
    username: env.CLICKHOUSE_USER ?? "default",
    password: env.CLICKHOUSE_PASSWORD ?? "",
    database: env.CLICKHOUSE_DATABASE ?? "default",
  });
  const result = await client.query({ query: "SELECT 1 AS ok", format: "JSONEachRow" });
  const rows = await result.json();
  if (!rows[0]?.ok) throw new Error("Query failed");
  await client.close();
});

await check("Composio API", async () => {
  if (!env.COMPOSIO_API_KEY) throw new Error("Not configured yet");
  const res = await fetch("https://backend.composio.dev/api/v3/connected_accounts", {
    headers: { "x-api-key": env.COMPOSIO_API_KEY },
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
});

await check("PR-Sentry health", async () => {
  const res = await fetch(`${env.PR_SENTRY_URL ?? "http://localhost:4000"}/health`);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
});

await check("CortexLens home", async () => {
  const res = await fetch("http://localhost:3000/");
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
});

await check("PR-Sentry mock review", async () => {
  const res = await fetch(`${env.PR_SENTRY_URL ?? "http://localhost:4000"}/api/review`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ useMock: true, mockIndex: 0 }),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const data = await res.json();
  if (!data.memory?.status) throw new Error("Invalid response");
});

await check("CortexLens stress test", async () => {
  const res = await fetch("http://localhost:3000/api/simulate", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ mockPRIndex: 0 }),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const data = await res.json();
  if (!data.reliabilityScore) throw new Error("Invalid response");
});

console.log(JSON.stringify(results, null, 2));
