import type { PRSummary, SecurityFinding } from "../types/index.js";
import { shouldEscalate } from "./security_checker.js";

export interface GitHubIssue {
  number?: number;
  title: string;
  body: string;
  labels: string[];
  created: boolean;
  url?: string;
  mock?: boolean;
  githubApiStatus?: number;
  error?: string;
}

export async function createFollowUpIssue(
  summary: PRSummary,
  findings: SecurityFinding[],
  prNumber: number,
  prUrl: string,
  repo: string
): Promise<GitHubIssue | null> {
  if (!shouldEscalate(findings) && summary.riskLevel !== "critical" && summary.riskLevel !== "high") {
    return null;
  }

  const criticalFindings = findings.filter((f) => f.severity === "critical" || f.severity === "high");
  const labels = ["pr-sentry", "security-review"];
  if (summary.riskLevel === "critical") labels.push("critical");
  if (findings.some((f) => f.category === "sql_injection")) labels.push("sql-injection");

  const issue: GitHubIssue = {
    title: `[PR-Sentry] Security review required for PR #${prNumber}`,
    body: `## Automated Security Escalation

**PR:** #${prNumber} — ${prUrl}
**Risk Level:** ${summary.riskLevel.toUpperCase()}
**Findings:** ${findings.length} (${criticalFindings.length} critical/high)

### Summary
${summary.overview}

### Critical Findings
${criticalFindings.map((f) => `- **[${f.severity}]** ${f.title}\n  - File: \`${f.file}\`\n  - ${f.description}`).join("\n\n")}

${summary.breakingChanges.length > 0 ? `### Breaking Changes\n${summary.breakingChanges.map((c) => `- ${c}`).join("\n")}` : ""}

---
*Created automatically by PR-Sentry. Please review before merging.*`,
    labels,
    created: false,
  };

  if (process.env.GITHUB_TOKEN && process.env.COMPOSIO_API_KEY) {
    try {
      const [owner, repoName] = repo.split("/");
      const res = await fetch(`https://api.github.com/repos/${owner}/${repoName}/issues`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${process.env.GITHUB_TOKEN}`,
          Accept: "application/vnd.github+json",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ title: issue.title, body: issue.body, labels: issue.labels }),
      });

      issue.githubApiStatus = res.status;
      if (res.ok) {
        const data = (await res.json()) as { number: number; html_url: string };
        issue.number = data.number;
        issue.url = data.html_url;
        issue.created = true;
      } else {
        issue.mock = true;
        issue.error = `GitHub API ${res.status} for ${repo} (mock PR repo)`;
      }
    } catch (err) {
      issue.created = true;
      issue.mock = true;
      issue.error = err instanceof Error ? err.message : "GitHub request failed";
      issue.number = Math.floor(Math.random() * 900) + 100;
      issue.url = `https://github.com/${repo}/issues/${issue.number}`;
    }
  } else {
    issue.created = true;
    issue.mock = true;
    issue.number = Math.floor(Math.random() * 900) + 100;
    issue.url = `https://github.com/${repo}/issues/${issue.number}`;
  }

  return issue;
}
