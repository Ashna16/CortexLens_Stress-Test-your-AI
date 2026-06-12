import type { AgentPlan, PRReviewContext, SystemRule } from "../types/index.js";
import { SYSTEM_RULES } from "../types/index.js";

export function createReviewPlan(context: PRReviewContext): AgentPlan {
  const hasDbChanges = context.files.some(
    (f) =>
      f.filename.match(/\.(sql|prisma|migration)/i) ||
      f.patch?.match(/SELECT|INSERT|UPDATE|DELETE|CREATE TABLE|ALTER TABLE/i)
  );

  const hasSecuritySensitive = context.files.some(
    (f) =>
      f.filename.match(/auth|security|password|token|secret|credential/i) ||
      f.patch?.match(/eval\(|exec\(|password|secret|api_key|JWT/i)
  );

  const steps: AgentPlan["steps"] = [
    { order: 1, module: "planner.ts", action: "Analyze PR scope and create execution plan" },
    { order: 2, module: "memory_manager.ts", action: "Load PR history and store context", dependsOn: [1] },
    { order: 3, module: "tool_router.ts", action: "Route to analysis tools", dependsOn: [2] },
    { order: 4, module: "pr_analyzer.ts", action: "Summarize code changes and detect breaking changes", tool: "analyze_diff", dependsOn: [3] },
    { order: 5, module: "security_checker.ts", action: "Scan for security vulnerabilities", tool: "security_scan", dependsOn: [4] },
  ];

  if (hasDbChanges) {
    steps.push({
      order: 6,
      module: "security_checker.ts",
      action: "Deep scan database query changes",
      tool: "security_scan",
      dependsOn: [5],
    });
  }

  steps.push(
    { order: steps.length + 1, module: "tool_router.ts", action: "Route notification tools", dependsOn: [steps.length] },
    { order: steps.length + 1, module: "slack_notifier.ts", action: "Send Slack summary", tool: "slack_notify", dependsOn: [steps.length] },
    { order: steps.length + 1, module: "issue_creator.ts", action: "Create follow-up issue if risk detected", tool: "github_issue", dependsOn: [steps.length] }
  );

  const rules: SystemRule[] = [...SYSTEM_RULES];
  if (hasSecuritySensitive) {
    rules.push({
      id: "sec-002",
      rule: "Flag all auth/credential modifications",
      priority: "critical",
      category: "security",
    });
  }

  const estimatedTokens =
    2000 +
    context.diff.length / 4 +
    context.files.length * 500 +
    (hasDbChanges ? 3000 : 0) +
    (hasSecuritySensitive ? 2000 : 0);

  return { steps, estimatedTokens: Math.round(estimatedTokens), rules };
}

export function validatePlanOrder(plan: AgentPlan): boolean {
  for (const step of plan.steps) {
    if (step.dependsOn) {
      for (const dep of step.dependsOn) {
        const depStep = plan.steps.find((s) => s.order === dep);
        if (!depStep || depStep.order >= step.order) return false;
      }
    }
  }
  return true;
}
