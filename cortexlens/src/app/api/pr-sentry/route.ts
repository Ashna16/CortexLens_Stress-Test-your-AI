import { NextResponse } from "next/server";

const PR_SENTRY_URL = process.env.PR_SENTRY_URL ?? "http://localhost:4000";

export async function GET() {
  try {
    const res = await fetch(`${PR_SENTRY_URL}/api/modules`, { next: { revalidate: 60 } });
    if (res.ok) return NextResponse.json(await res.json());
  } catch {
    // Fall through to mock
  }

  return NextResponse.json({
    modules: [
      { id: "planner", file: "planner.ts", description: "Creates execution plan from PR context" },
      { id: "memory_manager", file: "memory_manager.ts", description: "Stores and retrieves PR review history" },
      { id: "tool_router", file: "tool_router.ts", description: "Routes tool calls to appropriate modules" },
      { id: "pr_analyzer", file: "pr_analyzer.ts", description: "Summarizes diffs and detects breaking changes" },
      { id: "security_checker", file: "security_checker.ts", description: "Scans for security vulnerabilities" },
      { id: "slack_notifier", file: "slack_notifier.ts", description: "Sends Slack notifications" },
      { id: "issue_creator", file: "issue_creator.ts", description: "Creates GitHub issues for high-risk PRs" },
    ],
    source: "mock",
  });
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const res = await fetch(`${PR_SENTRY_URL}/api/review`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    if (res.ok) return NextResponse.json(await res.json());
  } catch {
    // Fall through
  }

  return NextResponse.json({ error: "PR-Sentry unavailable. Start with: npm run dev:sentry" }, { status: 503 });
}
