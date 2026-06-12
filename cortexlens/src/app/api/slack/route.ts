import { NextResponse } from "next/server";
import type { SlackFailurePayload } from "@/lib/slackNotifier";

function formatFailure(p: SlackFailurePayload): object {
  return {
    text: "🚨 CortexLens Alert — PRSentry Failure Detected",
    blocks: [
      {
        type: "header",
        text: { type: "plain_text", text: "🚨 CortexLens Alert — PRSentry Failure" },
      },
      {
        type: "section",
        fields: [
          { type: "mrkdwn", text: `*Token Count:*\n${p.tokenCount?.toLocaleString()}` },
          { type: "mrkdwn", text: `*Severity:*\n${p.severity}` },
          { type: "mrkdwn", text: `*Failed Rule:*\n${p.failedRule}` },
          { type: "mrkdwn", text: `*Failed Module:*\n${p.failedModule}` },
        ],
      },
      {
        type: "section",
        text: {
          type: "mrkdwn",
          text: `*What happened:* ${p.whatHappened}\n*Customer:* "${p.customerMessage}"\n*Agent:* "${p.agentResponse}"\n*Suggested fix:* ${p.suggestedFix}`,
        },
      },
    ],
  };
}

function formatSummary(p: SlackFailurePayload): object {
  return {
    text: "📊 CortexLens Stress Test Complete — PRSentry",
    blocks: [
      {
        type: "header",
        text: { type: "plain_text", text: "📊 CortexLens Stress Test Complete" },
      },
      {
        type: "section",
        fields: [
          { type: "mrkdwn", text: `*Final Reliability:*\n${p.finalReliability}/100` },
          { type: "mrkdwn", text: `*Total Failures:*\n${p.totalFailures}` },
          { type: "mrkdwn", text: `*First Failure At:*\n${p.firstFailureAt?.toLocaleString()} tokens` },
          {
            type: "mrkdwn",
            text: `*Critical Failure At:*\n${p.criticalFailureAt?.toLocaleString()} tokens`,
          },
        ],
      },
      {
        type: "section",
        text: {
          type: "mrkdwn",
          text: `*Most Vulnerable Module:* ${p.mostVulnerableModule}\n*Recommendation:* Implement context window management and periodic rule reinforcement`,
        },
      },
    ],
  };
}

export async function POST(request: Request) {
  const webhook = process.env.SLACK_WEBHOOK_URL;
  if (!webhook) {
    return NextResponse.json({ sent: false, reason: "SLACK_WEBHOOK_URL not configured" });
  }

  const payload = (await request.json()) as SlackFailurePayload;
  const body = payload.type === "summary" ? formatSummary(payload) : formatFailure(payload);

  try {
    const res = await fetch(webhook, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    return NextResponse.json({ sent: res.ok });
  } catch (err) {
    return NextResponse.json(
      { sent: false, error: err instanceof Error ? err.message : "Slack failed" },
      { status: 500 }
    );
  }
}

export async function GET() {
  return NextResponse.json({
    connected: Boolean(process.env.SLACK_WEBHOOK_URL),
    composio: Boolean(process.env.COMPOSIO_API_KEY),
  });
}
