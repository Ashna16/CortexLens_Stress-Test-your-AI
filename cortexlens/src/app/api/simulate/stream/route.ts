import { buildContextNoise, chunkText, STRESS_LEVELS } from "@/lib/simulation/context-noise";
import { evaluateStage } from "@/lib/simulation/stage-evaluator";
import { computeDegradation } from "@/lib/simulation/chaos-engine";
import { fetchLivePRReview } from "@/lib/pr-sentry-client";
import { buildIntegrationTrail } from "@/lib/integration-trail";
import { analyzePRSentryCodebase } from "@/lib/parser/dependency-parser";
import { metricsStore } from "@/lib/clickhouse/store";
import type { FailureReport, SimulationResult, StressStage } from "@/lib/types";

const delay = (ms: number) => new Promise((r) => setTimeout(r, ms));

export async function POST(request: Request) {
  const body = await request.json().catch(() => ({}));
  const mockPRIndex = body.mockPRIndex ?? 0;

  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      const send = (event: string, data: unknown) => {
        controller.enqueue(encoder.encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`));
      };

      try {
        const startedAt = new Date().toISOString();
        const simId = `sim-${Date.now()}`;
        const stages: StressStage[] = [];
        const failures: FailureReport[] = [];
        let baselineFindings = 0;
        let lastReview = null;

        send("run_start", { simId, mockPRIndex });

        for (let i = 0; i < STRESS_LEVELS.length; i++) {
          const tokenCount = STRESS_LEVELS[i];
          const label = tokenCount >= 1000 ? `${tokenCount / 1000}k` : String(tokenCount);
          const noise = buildContextNoise(tokenCount);
          const isLast = i === STRESS_LEVELS.length - 1;

          send("stage_start", { tokenCount, label, index: i });

          for (const chunk of chunkText(noise, 64)) {
            send("context_chunk", { text: chunk, tokenCount });
            await delay(18);
          }

          send("pr_sentry_call", { tokenCount, message: `→ POST /api/review @ ${label} tokens` });
          await delay(200);

          const review = await fetchLivePRReview(mockPRIndex, {
            injectedContext: noise,
            tokenLoad: tokenCount,
            skipSlack: !isLast,
            skipIssue: !isLast,
          });

          lastReview = review;

          if (review) {
            if (i === 0) baselineFindings = review.memory.securityFindings?.length ?? 0;
            for (const log of review.memory.executionLog) {
              send("agent_log", {
                module: log.module,
                action: log.action,
                status: log.status,
                durationMs: log.durationMs,
                tokenCount,
              });
              await delay(80);
            }
          }

          const evaluation = evaluateStage(tokenCount, mockPRIndex, review, baselineFindings);
          const metrics = computeDegradation(tokenCount);

          const stage: StressStage = {
            tokenCount,
            label,
            status: evaluation.status,
            reliabilityScore: metrics.reliability,
            instructionRetention: metrics.instructionRetention,
            securityRuleRetention: metrics.securityRuleRetention,
            toolAccuracy: metrics.toolAccuracy,
            contradictionRate: metrics.contradictionRate,
            hallucinationRate: metrics.hallucinationRate,
            goalCompletion: metrics.goalCompletion,
            summaryCorrectness: metrics.summaryCorrectness,
            events: evaluation.events,
          };
          stages.push(stage);

          if (evaluation.failed) {
            failures.push(evaluation.failed);
            send("failure_detected", { failure: evaluation.failed, stage });
          }

          send("stage_complete", {
            stage,
            review: review
              ? {
                  riskLevel: review.memory.summary?.riskLevel,
                  findings: review.memory.securityFindings?.length ?? 0,
                  prNumber: review.memory.prNumber,
                }
              : null,
          });

          await delay(300);
        }

        const analysis = analyzePRSentryCodebase();
        const integrationTrail = buildIntegrationTrail(lastReview, { simulationId: simId });

        const result: SimulationResult = {
          id: simId,
          startedAt,
          completedAt: new Date().toISOString(),
          reliabilityScore: stages.find((s) => s.tokenCount === 40000)?.reliabilityScore ?? 72,
          failureThreshold: failures[0]?.failed_at_tokens ?? 58000,
          currentTokenLoad: failures[0]?.failed_at_tokens ?? 58000,
          toolAccuracy: stages.find((s) => s.tokenCount === 60000)?.toolAccuracy ?? 65,
          contradictionCount: failures.length,
          stages,
          failures: failures.length ? failures : [],
          toolTraces: lastReview
            ? lastReview.memory.executionLog.map((log) => ({
                tool: log.module.replace(".ts", ""),
                module: log.module,
                status:
                  log.status === "success"
                    ? "success"
                    : log.status === "skipped"
                      ? "skipped"
                      : "failed",
                latencyMs: log.durationMs ?? 0,
                timestamp: log.timestamp,
                details: log.action,
              }))
            : [],
          dependencyGraph: analysis.dependencyGraph,
          modules: analysis.modules,
          observability: {
            totalTokens: STRESS_LEVELS[STRESS_LEVELS.length - 1],
            modelCalls: stages.length,
            toolCalls: lastReview?.memory.executionLog.length ?? 0,
            avgLatencyMs: lastReview
              ? Math.round(
                  lastReview.memory.executionLog.reduce((s, l) => s + (l.durationMs ?? 0), 0) /
                    Math.max(1, lastReview.memory.executionLog.length)
                )
              : 0,
            traces: [],
          },
          simulationMode: "live",
          liveRun: lastReview
            ? {
                available: true,
                memoryId: lastReview.memory.id,
                prNumber: lastReview.memory.prNumber,
                prTitle: lastReview.memory.context?.prTitle,
                riskLevel: lastReview.memory.summary?.riskLevel,
                findingsCount: lastReview.memory.securityFindings?.length,
                slackNotified: lastReview.memory.slackNotified,
                issueCreated: lastReview.memory.issueCreated,
                executionLog: lastReview.memory.executionLog,
              }
            : { available: false },
          integrationTrail,
        };

        await metricsStore.save(result);
        send("complete", result);
      } catch (err) {
        send("error", { message: err instanceof Error ? err.message : "Stream failed" });
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
    },
  });
}
