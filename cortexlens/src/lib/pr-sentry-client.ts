const PR_SENTRY_URL = process.env.PR_SENTRY_URL ?? "http://localhost:4000";

export interface LiveExecutionLog {
  module: string;
  action: string;
  status: string;
  timestamp: string;
  durationMs?: number;
  output?: unknown;
  error?: string;
}

export interface LivePRReview {
  memory: {
    id: string;
    prNumber: number;
    context?: { prTitle?: string };
    status: string;
    summary?: {
      overview: string;
      riskLevel: string;
      breakingChanges: string[];
      analysisMeta?: {
        model: string;
        provider: string;
        inputTokens?: number;
        outputTokens?: number;
      };
    };
    securityFindings: { severity: string; title: string; file: string }[];
    executionLog: LiveExecutionLog[];
    slackNotified: boolean;
    issueCreated: boolean;
    issueNumber?: number;
  };
  reliabilityMetrics?: {
    tokenEstimate: number;
    toolsUsed: string[];
  };
}

export async function fetchLivePRReview(
  mockIndex: number,
  opts?: {
    injectedContext?: string;
    tokenLoad?: number;
    skipSlack?: boolean;
    skipIssue?: boolean;
  }
): Promise<LivePRReview | null> {
  try {
    const res = await fetch(`${PR_SENTRY_URL}/api/review`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        useMock: true,
        mockIndex,
        injectedContext: opts?.injectedContext,
        tokenLoad: opts?.tokenLoad,
        skipSlack: opts?.skipSlack ?? true,
        skipIssue: opts?.skipIssue ?? true,
      }),
      cache: "no-store",
    });
    if (!res.ok) return null;
    return (await res.json()) as LivePRReview;
  } catch {
    return null;
  }
}
