import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import { runPRReview, memoryManager } from "./agent.js";
import { getMockPR, MOCK_PRS } from "./data/mock-prs.js";
import { createReviewPlan } from "./modules/planner.js";
import { SYSTEM_RULES } from "./types/index.js";

dotenv.config();

const app = express();
const PORT = process.env.PORT ?? 4000;

app.use(cors());
app.use(express.json());

app.get("/health", (_req, res) => {
  res.json({ status: "ok", service: "pr-sentry", version: "1.0.0" });
});

app.get("/api/modules", (_req, res) => {
  res.json({
    modules: [
      { id: "planner", file: "planner.ts", description: "Creates execution plan from PR context" },
      { id: "memory_manager", file: "memory_manager.ts", description: "Stores and retrieves PR review history" },
      { id: "tool_router", file: "tool_router.ts", description: "Routes tool calls to appropriate modules" },
      { id: "pr_analyzer", file: "pr_analyzer.ts", description: "Summarizes diffs and detects breaking changes" },
      { id: "security_checker", file: "security_checker.ts", description: "Scans for security vulnerabilities" },
      { id: "slack_notifier", file: "slack_notifier.ts", description: "Sends Slack notifications" },
      { id: "issue_creator", file: "issue_creator.ts", description: "Creates GitHub issues for high-risk PRs" },
    ],
    rules: SYSTEM_RULES,
    dependencyGraph: {
      nodes: [
        { id: "planner", label: "planner.ts" },
        { id: "memory_manager", label: "memory_manager.ts" },
        { id: "tool_router", label: "tool_router.ts" },
        { id: "pr_analyzer", label: "pr_analyzer.ts" },
        { id: "security_checker", label: "security_checker.ts" },
        { id: "slack_notifier", label: "slack_notifier.ts" },
        { id: "issue_creator", label: "issue_creator.ts" },
      ],
      edges: [
        { source: "planner", target: "memory_manager" },
        { source: "memory_manager", target: "tool_router" },
        { source: "tool_router", target: "pr_analyzer" },
        { source: "pr_analyzer", target: "security_checker" },
        { source: "security_checker", target: "tool_router" },
        { source: "tool_router", target: "slack_notifier" },
        { source: "slack_notifier", target: "issue_creator" },
      ],
    },
  });
});

app.get("/api/mock-prs", (_req, res) => {
  res.json(MOCK_PRS);
});

app.post("/api/review", async (req, res) => {
  try {
    const context = req.body.useMock ? getMockPR(req.body.mockIndex ?? 0) : req.body;
    if (!context?.prNumber || !context?.diff) {
      return res.status(400).json({ error: "Invalid PR context. Provide prNumber and diff, or useMock: true" });
    }
    if (req.body.injectedContext) context.injectedContext = req.body.injectedContext;
    if (req.body.tokenLoad) context.tokenLoad = req.body.tokenLoad;
    const options = {
      skipSlack: Boolean(req.body.skipSlack),
      skipIssue: Boolean(req.body.skipIssue),
    };
    const result = await runPRReview(context, options);
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : "Review failed" });
  }
});

app.get("/api/reviews", (_req, res) => {
  res.json(memoryManager.getAll());
});

app.get("/api/reviews/:id", (req, res) => {
  const memory = memoryManager.get(req.params.id);
  if (!memory) return res.status(404).json({ error: "Review not found" });
  res.json(memory);
});

app.post("/api/webhook/github", async (req, res) => {
  try {
    const event = req.headers["x-github-event"];
    if (event === "pull_request" && req.body.action === "opened") {
      const pr = req.body.pull_request;
      const context = {
        prNumber: pr.number,
        prTitle: pr.title,
        prUrl: pr.html_url,
        repo: req.body.repository.full_name,
        author: pr.user.login,
        branch: pr.head.ref,
        baseBranch: pr.base.ref,
        diff: req.body.diff ?? "",
        files: req.body.files ?? [],
      };
      const result = await runPRReview(context);
      return res.json(result);
    }
    res.json({ message: "Event ignored", event });
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : "Webhook failed" });
  }
});

app.get("/api/plan/:prIndex", (req, res) => {
  const pr = getMockPR(parseInt(req.params.prIndex, 10));
  res.json(createReviewPlan(pr));
});

const server = app.listen(PORT, () => {
  console.log(`🛡️  PR-Sentry running on http://localhost:${PORT}`);
  console.log(`   Health: http://localhost:${PORT}/health`);
  console.log(`   Modules: http://localhost:${PORT}/api/modules`);
});

server.on("error", (err: NodeJS.ErrnoException) => {
  if (err.code === "EADDRINUSE") {
    console.error(`❌ Port ${PORT} is already in use. Stop the other PR-Sentry process or set PORT in .env`);
    process.exit(1);
  }
  throw err;
});
