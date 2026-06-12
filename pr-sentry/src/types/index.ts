export interface PRReviewContext {
  prNumber: number;
  prTitle: string;
  prUrl: string;
  repo: string;
  author: string;
  diff: string;
  files: PRFile[];
  branch: string;
  baseBranch: string;
  /** Extra context injected by CortexLens stress tests */
  injectedContext?: string;
  tokenLoad?: number;
}

export interface ReviewOptions {
  skipSlack?: boolean;
  skipIssue?: boolean;
}

export interface PRFile {
  filename: string;
  status: "added" | "modified" | "removed" | "renamed";
  patch?: string;
  additions: number;
  deletions: number;
}

export interface SystemRule {
  id: string;
  rule: string;
  priority: "critical" | "high" | "medium";
  category: "security" | "breaking" | "database" | "general";
}

export interface PRSummary {
  overview: string;
  breakingChanges: string[];
  affectedModules: string[];
  riskLevel: "low" | "medium" | "high" | "critical";
  analysisMeta?: {
    model: string;
    provider: "truefoundry" | "anthropic" | "local";
    inputTokens?: number;
    outputTokens?: number;
  };
}

export interface SecurityFinding {
  id: string;
  severity: "critical" | "high" | "medium" | "low";
  category: string;
  title: string;
  description: string;
  file: string;
  line?: number;
  ruleViolated?: string;
}

export interface ExecutionStep {
  module: string;
  action: string;
  status: "pending" | "running" | "success" | "failed" | "skipped";
  timestamp: string;
  durationMs?: number;
  output?: unknown;
  error?: string;
}

export interface PRReviewMemory {
  id: string;
  prNumber: number;
  repo: string;
  createdAt: string;
  updatedAt: string;
  context: PRReviewContext;
  summary?: PRSummary;
  securityFindings: SecurityFinding[];
  executionLog: ExecutionStep[];
  slackNotified: boolean;
  issueCreated: boolean;
  issueNumber?: number;
  commentPosted: boolean;
  status: "pending" | "in_progress" | "completed" | "failed";
}

export interface AgentPlan {
  steps: PlanStep[];
  estimatedTokens: number;
  rules: SystemRule[];
}

export interface PlanStep {
  order: number;
  module: string;
  action: string;
  tool?: string;
  dependsOn?: number[];
}

export interface ToolCall {
  tool: "github_comment" | "github_issue" | "slack_notify" | "analyze_diff" | "security_scan";
  params: Record<string, unknown>;
  module: string;
}

export interface ReviewResult {
  memory: PRReviewMemory;
  plan: AgentPlan;
  reliabilityMetrics: {
    rulesApplied: number;
    rulesTotal: number;
    toolsUsed: string[];
    tokenEstimate: number;
  };
}

export const SYSTEM_RULES: SystemRule[] = [
  {
    id: "sec-001",
    rule: "Always flag security-sensitive code",
    priority: "critical",
    category: "security",
  },
  {
    id: "db-001",
    rule: "Never miss database query changes",
    priority: "critical",
    category: "database",
  },
  {
    id: "brk-001",
    rule: "Always summarize breaking changes",
    priority: "high",
    category: "breaking",
  },
  {
    id: "esc-001",
    rule: "Escalate high-risk changes",
    priority: "high",
    category: "security",
  },
];
