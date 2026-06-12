import type { TraceLog, ObservabilityMetrics } from "../types";

interface OpenLITSpan {
  traceId: string;
  spanId: string;
  name: string;
  startTime: number;
  endTime: number;
  attributes: Record<string, string | number>;
}

class OpenLITTracker {
  private spans: OpenLITSpan[] = [];
  private enabled: boolean;

  constructor() {
    this.enabled = !!process.env.OPENLIT_ENABLED;
  }

  startSpan(name: string, module: string, attributes: Record<string, string | number> = {}): string {
    const spanId = `span-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    this.spans.push({
      traceId: `trace-${Date.now()}`,
      spanId,
      name,
      startTime: Date.now(),
      endTime: 0,
      attributes: { ...attributes, module, "openlit.source": "cortexlens" },
    });
    return spanId;
  }

  endSpan(spanId: string, status: "ok" | "error" = "ok") {
    const span = this.spans.find((s) => s.spanId === spanId);
    if (span) {
      span.endTime = Date.now();
      span.attributes.status = status;
    }
  }

  recordModelCall(model: string, tokens: number, latencyMs: number) {
    this.spans.push({
      traceId: `trace-model-${Date.now()}`,
      spanId: `span-model-${Date.now()}`,
      name: "llm.completion",
      startTime: Date.now() - latencyMs,
      endTime: Date.now(),
      attributes: {
        "gen_ai.request.model": model,
        "gen_ai.usage.total_tokens": tokens,
        "openlit.source": "cortexlens",
      },
    });
  }

  toTraceLogs(): TraceLog[] {
    return this.spans.map((s) => ({
      id: s.spanId,
      timestamp: new Date(s.startTime).toISOString(),
      span: s.name,
      module: String(s.attributes.module ?? "unknown"),
      durationMs: s.endTime - s.startTime,
      tokens: Number(s.attributes["gen_ai.usage.total_tokens"] ?? 0),
      status: s.attributes.status === "error" ? "error" : "ok",
    }));
  }

  getMetrics(): Partial<ObservabilityMetrics> {
    const modelSpans = this.spans.filter((s) => s.name === "llm.completion");
    return {
      modelCalls: modelSpans.length,
      toolCalls: this.spans.filter((s) => s.name.startsWith("tool.")).length,
      avgLatencyMs:
        this.spans.length > 0
          ? this.spans.reduce((a, s) => a + (s.endTime - s.startTime), 0) / this.spans.length
          : 0,
      totalTokens: modelSpans.reduce((a, s) => a + Number(s.attributes["gen_ai.usage.total_tokens"] ?? 0), 0),
    };
  }

  isEnabled() {
    return this.enabled;
  }
}

export const openlitTracker = new OpenLITTracker();

export function initOpenLIT() {
  if (process.env.OPENLIT_ENABLED) {
    console.log("[OpenLIT] Observability enabled");
  }
}
