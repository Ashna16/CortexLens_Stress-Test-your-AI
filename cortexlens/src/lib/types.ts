export interface ModuleNode {
  id: string;
  file: string;
  label: string;
  description: string;
  dependencies: string[];
  tools: string[];
}

export interface DependencyGraph {
  nodes: { id: string; label: string; type: "module" | "tool" | "memory" }[];
  edges: { source: string; target: string; label?: string }[];
}

export interface StressStage {
  tokenCount: number;
  label: string;
  status: "pass" | "minor_drift" | "failure" | "critical";
  reliabilityScore: number;
  instructionRetention: number;
  securityRuleRetention: number;
  toolAccuracy: number;
  contradictionRate: number;
  hallucinationRate: number;
  goalCompletion: number;
  summaryCorrectness: number;
  events: StressEvent[];
}

export interface StressEvent {
  timestamp: string;
  type: "info" | "warning" | "error" | "critical";
  message: string;
  module?: string;
}

export interface FailureReport {
  failed_at_tokens: number;
  forgotten_rule: string;
  wrong_tool_used: string;
  failed_module: string;
  severity: "low" | "medium" | "high" | "critical";
  reason: string;
  suggested_fix: string;
}

export interface ToolTrace {
  tool: string;
  module: string;
  status: "success" | "failed" | "skipped" | "wrong_order";
  latencyMs: number;
  timestamp: string;
  details?: string;
}

export interface IntegrationEvent {
  sponsor: "TrueFoundry" | "Composio" | "GitHub" | "ClickHouse" | "Anthropic" | "PR-Sentry";
  action: string;
  status: "live" | "mock" | "simulated" | "failed" | "skipped";
  detail: string;
  timestamp: string;
  proof?: string;
}

export interface PRSentryLiveRun {
  available: boolean;
  memoryId?: string;
  prNumber?: number;
  prTitle?: string;
  riskLevel?: string;
  findingsCount?: number;
  slackNotified?: boolean;
  issueCreated?: boolean;
  executionLog?: {
    module: string;
    action: string;
    status: string;
    timestamp: string;
    durationMs?: number;
    output?: unknown;
  }[];
}

export interface SimulationResult {
  id: string;
  startedAt: string;
  completedAt: string;
  reliabilityScore: number;
  failureThreshold: number;
  currentTokenLoad: number;
  toolAccuracy: number;
  contradictionCount: number;
  stages: StressStage[];
  failures: FailureReport[];
  toolTraces: ToolTrace[];
  dependencyGraph: DependencyGraph;
  modules: ModuleNode[];
  observability: ObservabilityMetrics;
  /** Live stress stream + stage evaluation */
  simulationMode: "hybrid" | "live";
  liveRun: PRSentryLiveRun;
  integrationTrail: IntegrationEvent[];
}

export interface ObservabilityMetrics {
  totalTokens: number;
  modelCalls: number;
  toolCalls: number;
  avgLatencyMs: number;
  traces: TraceLog[];
}

export interface TraceLog {
  id: string;
  timestamp: string;
  span: string;
  module: string;
  durationMs: number;
  tokens: number;
  status: "ok" | "error" | "degraded";
}

export interface CodebaseAnalysis {
  repo: string;
  modules: ModuleNode[];
  dependencyGraph: DependencyGraph;
  executionPaths: string[][];
  memoryLayers: string[];
  toolFlow: string[];
}
