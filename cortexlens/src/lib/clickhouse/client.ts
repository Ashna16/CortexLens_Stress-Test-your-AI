import { createClient, type ClickHouseClient } from "@clickhouse/client";

let client: ClickHouseClient | null = null;

export function isClickHouseConfigured(): boolean {
  return Boolean(process.env.CLICKHOUSE_URL);
}

export function getClickHouseClient(): ClickHouseClient {
  if (!isClickHouseConfigured()) {
    throw new Error("CLICKHOUSE_URL is not set");
  }

  if (!client) {
    client = createClient({
      url: process.env.CLICKHOUSE_URL,
      username: process.env.CLICKHOUSE_USER ?? "default",
      password: process.env.CLICKHOUSE_PASSWORD ?? "",
      database: process.env.CLICKHOUSE_DATABASE ?? "default",
      clickhouse_settings: {
        async_insert: 1,
        wait_for_async_insert: 1,
      },
    });
  }

  return client;
}

export async function ensureSimulationsTable(): Promise<void> {
  const ch = getClickHouseClient();
  await ch.command({
    query: `
      CREATE TABLE IF NOT EXISTS cortexlens_simulations (
        id String,
        started_at DateTime64(3),
        completed_at DateTime64(3),
        reliability_score Float32,
        failure_threshold UInt32,
        current_token_load UInt32,
        tool_accuracy Float32,
        contradiction_count UInt8,
        payload String
      ) ENGINE = MergeTree()
      ORDER BY (started_at, id)
    `,
  });
}
