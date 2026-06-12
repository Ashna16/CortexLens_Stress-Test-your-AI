import { readFileSync, writeFileSync, existsSync, mkdirSync } from "fs";
import { join, dirname } from "path";
import { fileURLToPath } from "url";
import { v4 as uuidv4 } from "uuid";
import type { PRReviewContext, PRReviewMemory, ExecutionStep } from "../types/index.js";

const __dirname = dirname(fileURLToPath(import.meta.url));
const MEMORY_DIR = join(__dirname, "../../data/memory");

function ensureMemoryDir() {
  if (!existsSync(MEMORY_DIR)) mkdirSync(MEMORY_DIR, { recursive: true });
}

export class MemoryManager {
  private memories: Map<string, PRReviewMemory> = new Map();

  constructor() {
    ensureMemoryDir();
    this.loadFromDisk();
  }

  private loadFromDisk() {
    if (!existsSync(MEMORY_DIR)) return;
    try {
      const indexPath = join(MEMORY_DIR, "index.json");
      if (existsSync(indexPath)) {
        const ids: string[] = JSON.parse(readFileSync(indexPath, "utf-8"));
        for (const id of ids) {
          const path = join(MEMORY_DIR, `${id}.json`);
          if (existsSync(path)) {
            const memory = JSON.parse(readFileSync(path, "utf-8")) as PRReviewMemory;
            this.memories.set(id, memory);
          }
        }
      }
    } catch {
      // Start fresh on corrupt data
    }
  }

  private persist(memory: PRReviewMemory) {
    ensureMemoryDir();
    writeFileSync(join(MEMORY_DIR, `${memory.id}.json`), JSON.stringify(memory, null, 2));
    const ids = Array.from(this.memories.keys());
    writeFileSync(join(MEMORY_DIR, "index.json"), JSON.stringify(ids));
  }

  create(context: PRReviewContext): PRReviewMemory {
    const memory: PRReviewMemory = {
      id: uuidv4(),
      prNumber: context.prNumber,
      repo: context.repo,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      context,
      securityFindings: [],
      executionLog: [],
      slackNotified: false,
      issueCreated: false,
      commentPosted: false,
      status: "pending",
    };
    this.memories.set(memory.id, memory);
    this.persist(memory);
    return memory;
  }

  get(id: string): PRReviewMemory | undefined {
    return this.memories.get(id);
  }

  getByPR(repo: string, prNumber: number): PRReviewMemory | undefined {
    return Array.from(this.memories.values()).find(
      (m) => m.repo === repo && m.prNumber === prNumber
    );
  }

  getHistory(repo: string, limit = 10): PRReviewMemory[] {
    return Array.from(this.memories.values())
      .filter((m) => m.repo === repo)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      .slice(0, limit);
  }

  logStep(memoryId: string, step: ExecutionStep): PRReviewMemory {
    const memory = this.memories.get(memoryId);
    if (!memory) throw new Error(`Memory ${memoryId} not found`);
    memory.executionLog.push(step);
    memory.updatedAt = new Date().toISOString();
    this.persist(memory);
    return memory;
  }

  update(memoryId: string, updates: Partial<PRReviewMemory>): PRReviewMemory {
    const memory = this.memories.get(memoryId);
    if (!memory) throw new Error(`Memory ${memoryId} not found`);
    Object.assign(memory, updates, { updatedAt: new Date().toISOString() });
    this.persist(memory);
    return memory;
  }

  getAll(): PRReviewMemory[] {
    return Array.from(this.memories.values());
  }

  /** Export memory as context strings for chaos testing */
  exportContextStrings(repo: string): string[] {
    return this.getHistory(repo, 50).map((m) => {
      const findings = m.securityFindings.map((f) => f.title).join(", ");
      return `PR #${m.prNumber}: ${m.summary?.overview ?? "No summary"} | Risk: ${m.summary?.riskLevel ?? "unknown"} | Findings: ${findings || "none"}`;
    });
  }
}

export const memoryManager = new MemoryManager();
