import { NextResponse } from "next/server";
import { runChaosSimulation } from "@/lib/simulation/chaos-engine";
import { metricsStore } from "@/lib/clickhouse/store";
import { openlitTracker } from "@/lib/openlit/tracker";
import { fetchLivePRReview } from "@/lib/pr-sentry-client";
import { buildIntegrationTrail } from "@/lib/integration-trail";

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => ({}));
    const mockPRIndex = body.mockPRIndex ?? 0;

    const liveReview = await fetchLivePRReview(mockPRIndex);

    const spanId = openlitTracker.startSpan("simulation.run", "chaos-engine");
    const result = await runChaosSimulation(mockPRIndex, {
      liveReview,
      integrationTrail: buildIntegrationTrail(liveReview, { simulationId: `pending` }),
    });
    openlitTracker.endSpan(spanId);

    const modelId =
      liveReview?.memory.summary?.analysisMeta?.model ??
      process.env.TRUEFOUNDRY_MODEL_ID ??
      "claude-haiku-4-5";
    const tokens =
      (liveReview?.memory.summary?.analysisMeta?.inputTokens ?? 0) +
      (liveReview?.memory.summary?.analysisMeta?.outputTokens ?? 0);
    openlitTracker.recordModelCall(modelId, tokens || result.observability.totalTokens, result.observability.avgLatencyMs);

    result.integrationTrail = buildIntegrationTrail(liveReview, { simulationId: result.id });
    await metricsStore.save(result);

    return NextResponse.json(result);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Simulation failed" },
      { status: 500 }
    );
  }
}

export async function GET() {
  const latest = await metricsStore.getLatest();
  if (!latest) {
    return NextResponse.json({ result: null });
  }
  return NextResponse.json(latest);
}
