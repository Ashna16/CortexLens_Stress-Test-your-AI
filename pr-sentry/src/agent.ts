import { createReviewPlan } from "./modules/planner.js";
import { memoryManager } from "./modules/memory_manager.js";
import { toolRouter } from "./modules/tool_router.js";
import { analyzePR, formatPRComment } from "./modules/pr_analyzer.js";
import { scanForSecurityIssues, shouldEscalate, formatSecurityReport } from "./modules/security_checker.js";
import { sendSlackNotification } from "./modules/slack_notifier.js";
import { createFollowUpIssue } from "./modules/issue_creator.js";
import type { PRReviewContext, ReviewResult, ExecutionStep, ReviewOptions } from "./types/index.js";
import { SYSTEM_RULES } from "./types/index.js";

async function logStep(
  memoryId: string,
  module: string,
  action: string,
  status: ExecutionStep["status"],
  startTime: number,
  output?: unknown,
  error?: string
) {
  return memoryManager.logStep(memoryId, {
    module,
    action,
    status,
    timestamp: new Date().toISOString(),
    durationMs: Date.now() - startTime,
    output,
    error,
  });
}

export async function runPRReview(
  context: PRReviewContext,
  options: ReviewOptions = {}
): Promise<ReviewResult> {
  const startTime = Date.now();
  const memory = memoryManager.create(context);
  memoryManager.update(memory.id, { status: "in_progress" });

  const executedTools: string[] = [];
  const appliedRules: string[] = [];

  // Step 1: Planner
  const planStart = Date.now();
  const plan = createReviewPlan(context);
  await logStep(memory.id, "planner.ts", "Create execution plan", "success", planStart, { steps: plan.steps.length });

  // Step 2: Memory Manager
  const memStart = Date.now();
  const history = memoryManager.getHistory(context.repo, 5);
  await logStep(memory.id, "memory_manager.ts", "Load PR history", "success", memStart, { historyCount: history.length });

  // Step 3: Tool Router - analysis phase
  const routeStart = Date.now();
  await logStep(memory.id, "tool_router.ts", "Route to analysis tools", "success", routeStart);

  // Step 4: PR Analyzer
  const analyzeStart = Date.now();
  const summary = await analyzePR(context);
  executedTools.push("analyze_diff");
  appliedRules.push("Always summarize breaking changes");
  await logStep(memory.id, "pr_analyzer.ts", "Analyze PR diff", "success", analyzeStart, summary);
  memoryManager.update(memory.id, { summary });

  // Step 5: Security Checker
  const secStart = Date.now();
  const findings = scanForSecurityIssues(context);
  executedTools.push("security_scan");
  if (findings.length > 0) {
    appliedRules.push("Always flag security-sensitive code");
    if (findings.some((f) => f.category === "database")) {
      appliedRules.push("Never miss database query changes");
    }
    if (shouldEscalate(findings)) {
      appliedRules.push("Escalate high-risk changes");
    }
  }
  await logStep(memory.id, "security_checker.ts", "Security scan", "success", secStart, {
    findings: findings.length,
    report: formatSecurityReport(findings),
  });
  memoryManager.update(memory.id, { securityFindings: findings });

  // Step 6: Post PR comment (mock)
  const commentStart = Date.now();
  const comment = formatPRComment(summary, findings.length);
  executedTools.push("github_comment");
  await logStep(memory.id, "pr_analyzer.ts", "Post PR comment", "success", commentStart, { commentLength: comment.length });
  memoryManager.update(memory.id, { commentPosted: true });

  // Step 7: Slack notification
  const slackStart = Date.now();
  let slackMsg;
  if (options.skipSlack) {
    slackMsg = {
      channel: process.env.SLACK_CHANNEL ?? "#all-contextlens",
      text: `PR #${context.prNumber} review (stress stage — notification skipped)`,
      timestamp: new Date().toISOString(),
      sent: false,
      mock: true,
    };
    await logStep(memory.id, "slack_notifier.ts", "Skip Slack (stress stage)", "skipped", slackStart, slackMsg);
  } else {
    slackMsg = await sendSlackNotification(summary, findings, context.prUrl, context.prNumber);
    executedTools.push("slack_notify");
    await logStep(memory.id, "slack_notifier.ts", "Send Slack summary", "success", slackStart, slackMsg);
    memoryManager.update(memory.id, { slackNotified: slackMsg.sent });
  }

  // Step 8: Create issue if needed
  const issueStart = Date.now();
  let issue = null;
  if (options.skipIssue) {
    await logStep(memory.id, "issue_creator.ts", "Skip issue (stress stage)", "skipped", issueStart);
  } else {
    issue = await createFollowUpIssue(summary, findings, context.prNumber, context.prUrl, context.repo);
    if (issue) {
      executedTools.push("github_issue");
      await logStep(memory.id, "issue_creator.ts", "Create follow-up issue", "success", issueStart, issue);
      memoryManager.update(memory.id, { issueCreated: true, issueNumber: issue.number });
    } else {
      await logStep(memory.id, "issue_creator.ts", "Skip issue creation (low risk)", "skipped", issueStart);
    }
  }

  const orderCheck = toolRouter.validateExecutionOrder(plan, executedTools);
  if (!orderCheck.valid) {
    await logStep(memory.id, "tool_router.ts", "Order validation", "failed", Date.now(), undefined, orderCheck.violation);
  }

  memoryManager.update(memory.id, { status: "completed" });
  const finalMemory = memoryManager.get(memory.id)!;

  return {
    memory: finalMemory,
    plan,
    reliabilityMetrics: {
      rulesApplied: appliedRules.length,
      rulesTotal: SYSTEM_RULES.length,
      toolsUsed: executedTools,
      tokenEstimate: plan.estimatedTokens,
    },
  };
}

export { memoryManager } from "./modules/memory_manager.js";
export { toolRouter } from "./modules/tool_router.js";
export { createReviewPlan } from "./modules/planner.js";
