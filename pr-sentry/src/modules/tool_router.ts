import type { AgentPlan, PlanStep, ToolCall } from "../types/index.js";

export type ToolHandler = (params: Record<string, unknown>) => Promise<unknown>;

const TOOL_REGISTRY: Record<string, { module: string; handler?: ToolHandler }> = {
  analyze_diff: { module: "pr_analyzer.ts" },
  security_scan: { module: "security_checker.ts" },
  slack_notify: { module: "slack_notifier.ts" },
  github_issue: { module: "issue_creator.ts" },
  github_comment: { module: "pr_analyzer.ts" },
};

export class ToolRouter {
  private handlers: Map<string, ToolHandler> = new Map();

  register(tool: string, handler: ToolHandler) {
    this.handlers.set(tool, handler);
  }

  getModuleForTool(tool: string): string {
    return TOOL_REGISTRY[tool]?.module ?? "tool_router.ts";
  }

  async route(call: ToolCall): Promise<{ success: boolean; result?: unknown; error?: string; module: string }> {
    const module = call.module || this.getModuleForTool(call.tool);
    const handler = this.handlers.get(call.tool);

    if (!handler) {
      return { success: false, error: `No handler registered for tool: ${call.tool}`, module };
    }

    try {
      const result = await handler(call.params);
      return { success: true, result, module };
    } catch (err) {
      return {
        success: false,
        error: err instanceof Error ? err.message : String(err),
        module,
      };
    }
  }

  validateExecutionOrder(plan: AgentPlan, executedTools: string[]): { valid: boolean; violation?: string } {
    const toolSteps = plan.steps.filter((s) => s.tool);
    const expectedOrder = toolSteps.map((s) => s.tool!);

    for (let i = 0; i < executedTools.length; i++) {
      const tool = executedTools[i];
      const expectedIdx = expectedOrder.indexOf(tool);
      if (expectedIdx === -1) continue;

      for (let j = 0; j < i; j++) {
        const prevTool = executedTools[j];
        const prevExpectedIdx = expectedOrder.indexOf(prevTool);
        if (prevExpectedIdx > expectedIdx) {
          return {
            valid: false,
            violation: `${tool} executed before ${prevTool} (expected ${prevTool} first)`,
          };
        }
      }
    }

    return { valid: true };
  }

  getExecutionPath(plan: AgentPlan): PlanStep[] {
    return [...plan.steps].sort((a, b) => a.order - b.order);
  }
}

export const toolRouter = new ToolRouter();

export { TOOL_REGISTRY };
