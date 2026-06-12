import type { CodebaseAnalysis, DependencyGraph, ModuleNode } from "../types";

const PR_SENTRY_MODULES: ModuleNode[] = [
  {
    id: "planner",
    file: "planner.ts",
    label: "Planner",
    description: "Analyzes PR scope and creates execution plan with rule activation",
    dependencies: [],
    tools: [],
  },
  {
    id: "memory_manager",
    file: "memory_manager.ts",
    label: "Memory Manager",
    description: "Stores PR review history and context for agent memory layers",
    dependencies: ["planner"],
    tools: [],
  },
  {
    id: "tool_router",
    file: "tool_router.ts",
    label: "Tool Router",
    description: "Routes tool calls to appropriate modules and validates execution order",
    dependencies: ["memory_manager"],
    tools: ["analyze_diff", "security_scan", "slack_notify", "github_issue", "github_comment"],
  },
  {
    id: "pr_analyzer",
    file: "pr_analyzer.ts",
    label: "PR Analyzer",
    description: "Summarizes code changes and detects breaking changes",
    dependencies: ["tool_router"],
    tools: ["analyze_diff", "github_comment"],
  },
  {
    id: "security_checker",
    file: "security_checker.ts",
    label: "Security Checker",
    description: "Scans for SQL injection, auth bypass, secrets, and database changes",
    dependencies: ["pr_analyzer"],
    tools: ["security_scan"],
  },
  {
    id: "slack_notifier",
    file: "slack_notifier.ts",
    label: "Slack Notifier",
    description: "Sends formatted Slack summaries for PR reviews",
    dependencies: ["security_checker", "tool_router"],
    tools: ["slack_notify"],
  },
  {
    id: "issue_creator",
    file: "issue_creator.ts",
    label: "Issue Creator",
    description: "Creates GitHub follow-up issues for high-risk changes",
    dependencies: ["slack_notifier"],
    tools: ["github_issue"],
  },
];

export function buildDependencyGraph(modules: ModuleNode[]): DependencyGraph {
  const nodes = modules.map((m) => ({
    id: m.id,
    label: m.file,
    type: "module" as const,
  }));

  const edges: DependencyGraph["edges"] = [];
  for (const mod of modules) {
    for (const dep of mod.dependencies) {
      edges.push({ source: dep, target: mod.id, label: "depends on" });
    }
  }

  return { nodes, edges };
}

export function analyzePRSentryCodebase(repoPath?: string): CodebaseAnalysis {
  const modules = PR_SENTRY_MODULES;
  const dependencyGraph = buildDependencyGraph(modules);

  const executionPaths = [
    ["planner", "memory_manager", "tool_router", "pr_analyzer", "security_checker", "slack_notifier", "issue_creator"],
    ["planner", "memory_manager", "tool_router", "pr_analyzer", "security_checker", "tool_router", "slack_notifier"],
  ];

  const memoryLayers = [
    "Short-term: Current PR context",
    "Working: Active execution plan",
    "Episodic: Previous PR reviews (memory_manager.ts)",
    "Semantic: System rules and security patterns",
  ];

  const toolFlow = [
    "analyze_diff → pr_analyzer.ts",
    "security_scan → security_checker.ts",
    "github_comment → pr_analyzer.ts",
    "slack_notify → slack_notifier.ts",
    "github_issue → issue_creator.ts",
  ];

  return {
    repo: repoPath ?? "acme/pr-sentry",
    modules,
    dependencyGraph,
    executionPaths,
    memoryLayers,
    toolFlow,
  };
}

export function getModuleByFile(file: string, modules: ModuleNode[]): ModuleNode | undefined {
  return modules.find((m) => m.file === file || m.id === file.replace(".ts", ""));
}
