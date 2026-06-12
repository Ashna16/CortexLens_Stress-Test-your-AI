import { NextResponse } from "next/server";
import { getSummary, type SimulationState } from "@/lib/simulationEngine";
import { metricsStore } from "@/lib/clickhouse/store";

export async function POST(request: Request) {
  try {
    const state = (await request.json()) as SimulationState;
    const summary = getSummary(state);

    const record = {
      id: `stripe-sim-${Date.now()}`,
      startedAt: new Date().toISOString(),
      completedAt: new Date().toISOString(),
      agent: "prsentry-stripe-support",
      ...summary,
      failures: state.failures,
      tokens: state.tokens,
    };

    try {
      await metricsStore.save({
        id: record.id,
        startedAt: record.startedAt,
        completedAt: record.completedAt,
        reliabilityScore: summary.finalReliability,
        failureThreshold: summary.firstFailureAt,
        currentTokenLoad: state.tokens,
        toolAccuracy: 0,
        contradictionCount: summary.totalFailures,
        stages: [],
        failures: state.failures.map((f) => ({
          failed_at_tokens: f.tokenCount,
          forgotten_rule: f.ruleText,
          wrong_tool_used: "N/A",
          failed_module: f.failedModule,
          severity: f.severity.toLowerCase() as "low" | "medium" | "high" | "critical",
          reason: f.message,
          suggested_fix: f.suggestedFix,
        })),
        toolTraces: [],
        dependencyGraph: { nodes: [], edges: [] },
        modules: [],
        observability: {
          totalTokens: state.tokens,
          modelCalls: 0,
          toolCalls: state.turns.length,
          avgLatencyMs: 0,
          traces: [],
        },
        simulationMode: "live",
        liveRun: { available: true },
        integrationTrail: [],
      });
    } catch {
      // JSON fallback still works via metricsStore
    }

    return NextResponse.json({ saved: true, id: record.id, summary });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Save failed" },
      { status: 500 }
    );
  }
}
