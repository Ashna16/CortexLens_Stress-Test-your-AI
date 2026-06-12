import { readFileSync, writeFileSync, existsSync, mkdirSync } from "fs";
import { join } from "path";
import type { SimulationResult } from "../types";
import {
  ensureSimulationsTable,
  getClickHouseClient,
  isClickHouseConfigured,
} from "./client";

const DATA_DIR = join(process.cwd(), "data");
const RESULTS_FILE = join(DATA_DIR, "simulations.json");

function ensureDataDir() {
  if (!existsSync(DATA_DIR)) mkdirSync(DATA_DIR, { recursive: true });
}

/** Local JSON fallback when ClickHouse is not configured */
class JsonMetricsStore {
  private results: SimulationResult[] = [];

  constructor() {
    this.load();
  }

  private load() {
    ensureDataDir();
    if (existsSync(RESULTS_FILE)) {
      try {
        this.results = JSON.parse(readFileSync(RESULTS_FILE, "utf-8"));
      } catch {
        this.results = [];
      }
    }
  }

  private persist() {
    ensureDataDir();
    writeFileSync(RESULTS_FILE, JSON.stringify(this.results, null, 2));
  }

  save(result: SimulationResult) {
    this.results.unshift(result);
    if (this.results.length > 50) this.results = this.results.slice(0, 50);
    this.persist();
    return result;
  }

  getLatest(): SimulationResult | null {
    return this.results[0] ?? null;
  }

  getAll(): SimulationResult[] {
    return this.results;
  }

  getById(id: string): SimulationResult | undefined {
    return this.results.find((r) => r.id === id);
  }
}

class HybridMetricsStore {
  private jsonStore = new JsonMetricsStore();
  private tableReady = false;

  private async ensureTable() {
    if (!this.tableReady && isClickHouseConfigured()) {
      await ensureSimulationsTable();
      this.tableReady = true;
    }
  }

  async save(result: SimulationResult): Promise<SimulationResult> {
    this.jsonStore.save(result);

    if (isClickHouseConfigured()) {
      try {
        await this.ensureTable();
        const ch = getClickHouseClient();
        await ch.insert({
          table: "cortexlens_simulations",
          values: [
            {
              id: result.id,
              started_at: result.startedAt,
              completed_at: result.completedAt,
              reliability_score: result.reliabilityScore,
              failure_threshold: result.failureThreshold,
              current_token_load: result.currentTokenLoad,
              tool_accuracy: result.toolAccuracy,
              contradiction_count: result.contradictionCount,
              payload: JSON.stringify(result),
            },
          ],
          format: "JSONEachRow",
        });
      } catch (err) {
        console.error("[ClickHouse] Failed to save simulation:", err);
      }
    }

    return result;
  }

  async getLatest(): Promise<SimulationResult | null> {
    if (isClickHouseConfigured()) {
      try {
        await this.ensureTable();
        const ch = getClickHouseClient();
        const rows = await ch.query({
          query: `
            SELECT payload FROM cortexlens_simulations
            ORDER BY started_at DESC
            LIMIT 1
          `,
          format: "JSONEachRow",
        });
        const data = (await rows.json()) as { payload: string }[];
        if (data[0]?.payload) {
          return JSON.parse(data[0].payload) as SimulationResult;
        }
      } catch (err) {
        console.error("[ClickHouse] Failed to fetch latest:", err);
      }
    }

    return this.jsonStore.getLatest();
  }

  async getAll(): Promise<SimulationResult[]> {
    if (isClickHouseConfigured()) {
      try {
        await this.ensureTable();
        const ch = getClickHouseClient();
        const rows = await ch.query({
          query: `
            SELECT payload FROM cortexlens_simulations
            ORDER BY started_at DESC
            LIMIT 50
          `,
          format: "JSONEachRow",
        });
        const data = (await rows.json()) as { payload: string }[];
        if (data.length > 0) {
          return data.map((row) => JSON.parse(row.payload) as SimulationResult);
        }
      } catch (err) {
        console.error("[ClickHouse] Failed to fetch all:", err);
      }
    }

    return this.jsonStore.getAll();
  }

  getById(id: string): SimulationResult | undefined {
    return this.jsonStore.getById(id);
  }

  /** Sync read for JSON-only paths */
  getLatestSync(): SimulationResult | null {
    return this.jsonStore.getLatest();
  }
}

export const metricsStore = new HybridMetricsStore();

export async function queryMetrics(_query: string): Promise<unknown[]> {
  const results = await metricsStore.getAll();
  return results.map((s) => ({
    id: s.id,
    reliability_score: s.reliabilityScore,
    failure_threshold: s.failureThreshold,
    token_load: s.currentTokenLoad,
    started_at: s.startedAt,
  }));
}
