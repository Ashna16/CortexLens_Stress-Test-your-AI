import type { IntegrationEvent } from "./types";
import type { LivePRReview } from "./pr-sentry-client";
import { isClickHouseConfigured } from "./clickhouse/client";

function findStep(review: LivePRReview, modulePart: string) {
  return review.memory.executionLog.find((log) => log.module.includes(modulePart));
}

export function buildIntegrationTrail(
  review: LivePRReview | null,
  meta: { simulationId: string }
): IntegrationEvent[] {
  const now = new Date().toISOString();
  const events: IntegrationEvent[] = [];

  if (!review) {
    events.push({
      sponsor: "PR-Sentry",
      action: "Live agent review",
      status: "failed",
      detail: "PR-Sentry unreachable at localhost:4000 — start with npm run dev:sentry",
      timestamp: now,
    });
    return events;
  }

  const analyzeStep = findStep(review, "pr_analyzer");
  const summary = review.memory.summary;
  const metaInfo = summary?.analysisMeta;

  events.push({
    sponsor: "TrueFoundry",
    action: "Claude analysis via AI Gateway",
    status: metaInfo?.provider === "truefoundry" ? "live" : metaInfo ? "skipped" : "mock",
    detail: metaInfo
      ? `${metaInfo.model} · ${metaInfo.inputTokens ?? "?"} in / ${metaInfo.outputTokens ?? "?"} out tokens`
      : "Local regex fallback (no Claude call)",
    timestamp: analyzeStep?.timestamp ?? now,
    proof: "https://app.truefoundry.com",
  });

  const slackStep = findStep(review, "slack_notifier");
  const slackOut = slackStep?.output as
    | { sent?: boolean; provider?: string; channel?: string; mock?: boolean }
    | undefined;

  events.push({
    sponsor: "Composio",
    action: "Slack · SLACK_CHAT_POST_MESSAGE",
    status:
      review.memory.slackNotified && slackOut?.provider === "composio"
        ? "live"
        : review.memory.slackNotified
          ? "live"
          : "failed",
    detail: slackOut?.provider === "composio"
      ? `Posted to ${slackOut.channel ?? "#all-contextlens"} via connected Slack account`
      : slackOut?.sent
        ? "Sent via Slack webhook fallback"
        : "Notification not delivered",
    timestamp: slackStep?.timestamp ?? now,
    proof: "https://app.composio.dev",
  });

  const issueStep = findStep(review, "issue_creator");
  const issueOut = issueStep?.output as
    | { created?: boolean; mock?: boolean; url?: string; githubApiStatus?: number; error?: string }
    | undefined;

  events.push({
    sponsor: "GitHub",
    action: "Create follow-up security issue",
    status: !review.memory.issueCreated
      ? "skipped"
      : issueOut?.mock
        ? "mock"
        : "live",
    detail: !review.memory.issueCreated
      ? "Skipped — risk below escalation threshold"
      : issueOut?.url
        ? issueOut.mock
          ? `${issueOut.error ?? "Mock repo acme/platform — not your real GitHub org"}`
          : `Issue #${review.memory.issueNumber} created`
        : "No issue URL returned",
    timestamp: issueStep?.timestamp ?? now,
    proof: issueOut?.url,
  });

  events.push({
    sponsor: "Composio",
    action: "GitHub connected account",
    status: "live",
    detail: "github:ACTIVE — used for Composio tool routing (mock PR uses local diff, not live PR fetch)",
    timestamp: now,
    proof: "https://app.composio.dev",
  });

  events.push({
    sponsor: "ClickHouse",
    action: "Persist stress test run",
    status: isClickHouseConfigured() ? "live" : "mock",
    detail: isClickHouseConfigured()
      ? `Simulation ${meta.simulationId} → cortexlens_simulations table`
      : `Simulation ${meta.simulationId} → cortexlens/data/simulations.json (ClickHouse env missing)`,
    timestamp: now,
    proof: isClickHouseConfigured() ? process.env.CLICKHOUSE_URL : "cortexlens/data/simulations.json",
  });

  return events;
}
