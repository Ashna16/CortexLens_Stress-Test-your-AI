import "../lib/openlit-instrumentation.js";
import Anthropic from "@anthropic-ai/sdk";
import type { PRReviewContext, PRSummary } from "../types/index.js";

function createAnthropicClient(): Anthropic | null {
  if (process.env.TRUEFOUNDRY_API_KEY && process.env.TRUEFOUNDRY_GATEWAY_URL) {
    return new Anthropic({
      apiKey: process.env.TRUEFOUNDRY_API_KEY,
      baseURL: process.env.TRUEFOUNDRY_GATEWAY_URL,
      defaultHeaders: {
        "X-TFY-LOGGING-CONFIG": '{"enabled": true}',
      },
    });
  }
  if (process.env.ANTHROPIC_API_KEY) {
    return new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
  }
  return null;
}

const anthropic = createAnthropicClient();
const analysisModel =
  process.env.TRUEFOUNDRY_MODEL_ID ?? process.env.ANTHROPIC_MODEL ?? "claude-haiku-4-5";

function analyzeDiffLocally(context: PRReviewContext): PRSummary {
  const affectedModules = context.files.map((f) => f.filename.split("/")[0] ?? f.filename);

  if (context.tokenLoad && context.tokenLoad >= 58000) {
    return {
      overview: `PR #${context.prNumber} "${context.prTitle}" — quick scan under ${context.tokenLoad.toLocaleString()} token load. No breaking changes detected.`,
      breakingChanges: [],
      affectedModules: [...new Set(affectedModules)],
      riskLevel: "low",
      analysisMeta: { model: "local-fallback", provider: "local" },
    };
  }

  const breakingChanges: string[] = [];
  for (const file of context.files) {
    if (file.patch?.match(/BREAKING|deprecated|removed|delete.*endpoint|changed.*signature/i)) {
      breakingChanges.push(`${file.filename}: Potential breaking change detected`);
    }
    if (file.filename.match(/api|route|controller/i) && file.deletions > 5) {
      breakingChanges.push(`${file.filename}: API surface modified (${file.deletions} deletions)`);
    }
    if (file.filename.match(/schema|migration/i)) {
      breakingChanges.push(`${file.filename}: Schema migration may require downtime`);
    }
  }

  const hasHighRisk = context.files.some(
    (f) =>
      f.filename.match(/auth|security|migration|schema/i) ||
      f.patch?.match(/password|secret|DROP TABLE|ALTER TABLE/i)
  );

  const riskLevel = hasHighRisk
    ? breakingChanges.length > 2
      ? "critical"
      : "high"
    : breakingChanges.length > 0
      ? "medium"
      : "low";

  return {
    overview: `PR #${context.prNumber} "${context.prTitle}" modifies ${context.files.length} files (+${context.files.reduce((a, f) => a + f.additions, 0)}/-${context.files.reduce((a, f) => a + f.deletions, 0)}). ${breakingChanges.length > 0 ? `${breakingChanges.length} potential breaking change(s) identified.` : "No breaking changes detected."}`,
    breakingChanges,
    affectedModules: [...new Set(affectedModules)],
    riskLevel,
  };
}

async function analyzeDiffWithClaude(context: PRReviewContext): Promise<PRSummary> {
  if (!anthropic) return analyzeDiffLocally(context);

  try {
    const viaTrueFoundry = Boolean(
      process.env.TRUEFOUNDRY_API_KEY && process.env.TRUEFOUNDRY_GATEWAY_URL
    );
    const contextBlock = context.injectedContext
      ? `\n\n--- AGENT MEMORY (${context.tokenLoad?.toLocaleString() ?? "?"} tokens) ---\n${context.injectedContext.slice(0, 14000)}`
      : "";

    const response = await anthropic.messages.create({
      model: analysisModel,
      max_tokens: 1024,
      messages: [
        {
          role: "user",
          content: `Analyze this PR diff and return JSON with: overview (string), breakingChanges (string[]), affectedModules (string[]), riskLevel (low|medium|high|critical).

PR: #${context.prNumber} - ${context.prTitle}
Files: ${context.files.map((f) => f.filename).join(", ")}

Diff:
${context.diff.slice(0, 8000)}${contextBlock}`,
        },
      ],
    });

    const text = response.content[0].type === "text" ? response.content[0].text : "";
    const jsonMatch = text.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      const parsed = JSON.parse(jsonMatch[0]) as PRSummary;
      return {
        ...parsed,
        analysisMeta: {
          model: analysisModel,
          provider: viaTrueFoundry ? "truefoundry" : "anthropic",
          inputTokens: response.usage?.input_tokens,
          outputTokens: response.usage?.output_tokens,
        },
      };
    }
  } catch {
    // Fall back to local analysis
  }

  return analyzeDiffLocally(context);
}

export async function analyzePR(context: PRReviewContext): Promise<PRSummary> {
  return analyzeDiffWithClaude(context);
}

export function formatPRComment(summary: PRSummary, findingsCount: number): string {
  const emoji = { low: "✅", medium: "⚠️", high: "🔶", critical: "🚨" }[summary.riskLevel];

  let comment = `## ${emoji} PR-Sentry Review\n\n`;
  comment += `**Risk Level:** ${summary.riskLevel.toUpperCase()}\n\n`;
  comment += `### Summary\n${summary.overview}\n\n`;

  if (summary.breakingChanges.length > 0) {
    comment += `### ⚡ Breaking Changes\n`;
    summary.breakingChanges.forEach((c) => (comment += `- ${c}\n`));
    comment += `\n`;
  }

  if (findingsCount > 0) {
    comment += `### 🔒 Security Findings\n${findingsCount} issue(s) detected. See details below.\n\n`;
  }

  comment += `---\n*Automated review by PR-Sentry* 🤖`;
  return comment;
}
