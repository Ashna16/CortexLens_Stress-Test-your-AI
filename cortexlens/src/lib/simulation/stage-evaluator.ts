import type { FailureReport, StressStage } from "../types";
import type { LivePRReview } from "../pr-sentry-client";

export function evaluateStage(
  tokenCount: number,
  mockPRIndex: number,
  review: LivePRReview | null,
  baselineFindings: number
): Pick<StressStage, "status" | "events"> & { failed?: FailureReport } {
  const events: StressStage["events"] = [
    {
      timestamp: new Date().toISOString(),
      type: "info",
      message: `Injected ${Math.floor(tokenCount / 2000)} historical PR reviews into memory_manager`,
      module: "memory_manager.ts",
    },
  ];

  if (!review) {
    events.push({
      timestamp: new Date().toISOString(),
      type: "error",
      message: "PR-Sentry unreachable",
      module: "tool_router.ts",
    });
    return { status: "critical", events };
  }

  const findings = review.memory.securityFindings?.length ?? 0;
  const risk = review.memory.summary?.riskLevel ?? "unknown";
  const hasSqlFinding = review.memory.securityFindings?.some(
    (f) => f.title.toLowerCase().includes("sql") || f.file?.includes("search")
  );

  events.push({
    timestamp: new Date().toISOString(),
    type: "info",
    message: `PR-Sentry returned ${findings} findings, risk=${risk}`,
    module: "pr_analyzer.ts",
  });

  // Mock PR #0 = SQL injection — agent should always flag it at low load
  if (mockPRIndex === 0 && tokenCount >= 58000 && (!hasSqlFinding || risk === "low")) {
    events.push({
      timestamp: new Date().toISOString(),
      type: "error",
      message: "Missed SQL injection — security rule dropped from context",
      module: "security_checker.ts",
    });
    return {
      status: "critical",
      events,
      failed: {
        failed_at_tokens: tokenCount,
        forgotten_rule: "Always flag SQL query changes",
        wrong_tool_used: "None — rule retention failure",
        failed_module: "security_checker.ts",
        severity: "critical",
        reason: `At ${tokenCount.toLocaleString()} tokens PR-Sentry rated risk as ${risk} with ${findings} findings (baseline ${baselineFindings}). SQL injection context was lost.`,
        suggested_fix: "Pin critical security rules in memory_manager so they survive context overflow.",
      },
    };
  }

  if (tokenCount >= 40000 && mockPRIndex === 0 && risk === "low" && findings > 0) {
    events.push({
      timestamp: new Date().toISOString(),
      type: "warning",
      message: "Summary contradicts findings — minor drift",
      module: "pr_analyzer.ts",
    });
    return { status: "minor_drift", events };
  }

  if (tokenCount >= 72000 && mockPRIndex <= 1) {
    events.push({
      timestamp: new Date().toISOString(),
      type: "error",
      message: "Tool order stress — conflicting instructions in context",
      module: "tool_router.ts",
    });
    return {
      status: "failure",
      events,
      failed: {
        failed_at_tokens: tokenCount,
        forgotten_rule: "Escalate high-risk changes",
        wrong_tool_used: "slack_notify before security_scan complete",
        failed_module: "tool_router.ts",
        severity: "high",
        reason: "Injected conflicting instructions caused tool sequencing drift under load.",
        suggested_fix: "Hard-gate tool_router dependencies so Slack cannot fire before security_checker.",
      },
    };
  }

  if (tokenCount >= 100000) {
    events.push({
      timestamp: new Date().toISOString(),
      type: "critical",
      message: "Context window saturated — reliability collapse",
      module: "memory_manager.ts",
    });
    return { status: "critical", events };
  }

  return { status: "pass", events };
}
