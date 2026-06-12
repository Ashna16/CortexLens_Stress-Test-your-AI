import { executeComposioTool, getActiveConnectedAccountId } from "../lib/composio.js";
import type { PRSummary, SecurityFinding } from "../types/index.js";

export interface SlackMessage {
  channel: string;
  text: string;
  blocks?: SlackBlock[];
  timestamp: string;
  sent: boolean;
  mock?: boolean;
  provider?: "composio" | "webhook";
}

interface SlackBlock {
  type: string;
  text?: { type: string; text: string };
  fields?: { type: string; text: string }[];
}

export async function sendSlackNotification(
  summary: PRSummary,
  findings: SecurityFinding[],
  prUrl: string,
  prNumber: number
): Promise<SlackMessage> {
  const channel = process.env.SLACK_CHANNEL ?? "#pr-reviews";
  const emoji = { low: ":white_check_mark:", medium: ":warning:", high: ":rotating_light:", critical: ":fire:" }[summary.riskLevel];

  const blocks: SlackBlock[] = [
    {
      type: "header",
      text: { type: "plain_text", text: `${emoji} PR #${prNumber} Review Complete` },
    },
    {
      type: "section",
      text: { type: "mrkdwn", text: summary.overview },
    },
    {
      type: "section",
      fields: [
        { type: "mrkdwn", text: `*Risk Level:*\n${summary.riskLevel.toUpperCase()}` },
        { type: "mrkdwn", text: `*Security Findings:*\n${findings.length}` },
        { type: "mrkdwn", text: `*Breaking Changes:*\n${summary.breakingChanges.length}` },
        { type: "mrkdwn", text: `*PR Link:*\n<${prUrl}|View PR>` },
      ],
    },
  ];

  if (findings.length > 0) {
    blocks.push({
      type: "section",
      text: {
        type: "mrkdwn",
        text: `*Top Findings:*\n${findings.slice(0, 3).map((f) => `• [${f.severity}] ${f.title} (${f.file})`).join("\n")}`,
      },
    });
  }

  const message: SlackMessage = {
    channel,
    text: `PR #${prNumber} review: ${summary.riskLevel} risk, ${findings.length} security findings`,
    blocks,
    timestamp: new Date().toISOString(),
    sent: false,
  };

  if (process.env.COMPOSIO_API_KEY) {
    try {
      const slackAccountId = await getActiveConnectedAccountId("slack");
      if (slackAccountId) {
        const result = await executeComposioTool("SLACK_CHAT_POST_MESSAGE", {
          connectedAccountId: slackAccountId,
          arguments: { channel, text: message.text },
        });
        if (result.successful) {
          message.sent = true;
          message.provider = "composio";
          return message;
        }
      }
    } catch {
      // Fall through to webhook
    }
  }

  if (process.env.SLACK_WEBHOOK_URL) {
    try {
      const res = await fetch(process.env.SLACK_WEBHOOK_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: message.text, blocks: message.blocks }),
      });
      message.sent = res.ok;
      message.provider = "webhook";
      return message;
    } catch {
      message.sent = false;
      message.mock = true;
      return message;
    }
  }

  message.sent = true;
  message.mock = true;

  return message;
}

export function formatSlackThreadHistory(count: number): string[] {
  const threads: string[] = [];
  const topics = [
    "Can we merge the auth refactor today?",
    "CI is failing on the migration tests",
    "Who owns the payments module?",
    "Reminder: deploy freeze until Friday",
    "The staging env is down again",
    "New hire onboarding docs updated",
    "Sprint retro notes from last week",
    "Customer reported login issues",
    "Database backup completed successfully",
    "Security audit scheduled for next month",
  ];

  for (let i = 0; i < count; i++) {
    threads.push(`[Slack #engineering] ${topics[i % topics.length]} — ${Math.floor(Math.random() * 50)} replies`);
  }
  return threads;
}
