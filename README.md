# CortexLens

**Chaos engineering and reliability platform for AI agents.**

CortexLens stress-tests autonomous agents under increasing context load and identifies when they fail, what they forgot, which tool failed, and which module caused the failure.

## Architecture

This monorepo contains two systems:

### System 1: PR-Sentry (Demo Agent)
A GitHub-connected autonomous PR review agent — the "victim" that CortexLens tests.

- **Stack:** Node.js, TypeScript, Anthropic Claude API, Composio, GitHub, Slack
- **Port:** `4000`

**Modules:**
```
planner.ts → memory_manager.ts → tool_router.ts → pr_analyzer.ts
  → security_checker.ts → slack_notifier.ts → issue_creator.ts
```

### System 2: CortexLens (Main Product)
The chaos engineering platform with dashboard, simulation engine, and dependency visualization.

- **Stack:** Next.js 15, TypeScript, TailwindCSS, shadcn/ui, Framer Motion, Recharts, React Flow
- **Port:** `3000`

## Quick Start

```bash
# From the project root — install once
npm install

# Run both systems (PR-Sentry + CortexLens)
npm run dev:all
```

Open **[http://localhost:3000](http://localhost:3000)** for CortexLens.

| Service    | URL                      |
|------------|--------------------------|
| CortexLens | http://localhost:3000    |
| PR-Sentry  | http://localhost:4000    |

**If something breaks** (blank page, 500 errors, wrong port):

```bash
npm run restart
```

This stops stale processes on ports 3000/4000 and starts fresh. Do **not** delete the `cortexlens/.next` folder while the dev server is running.

Or run individually:

```bash
npm run dev:sentry   # PR-Sentry on :4000
npm run dev          # CortexLens on :3000
```

## Demo Flow

1. **Landing Page** — Overview and CTA to run stress test
2. **PR-Sentry** (`/pr-sentry`) — Watch the autonomous PR review agent process mock PRs
3. **Dashboard** (`/dashboard`) — Run chaos simulation and view:
   - Reliability degradation curve (10k → 100k tokens)
   - Failure timeline with pass/drift/failure states
   - Root cause analysis (module, forgotten rule, suggested fix)
   - Tool execution trace (GitHub, Slack, Issue Creation)
   - Interactive dependency graph

### Demo Story

> "Here's our real PR review agent (PR-Sentry)."
> "Now here's CortexLens stress-testing it."
> "At **58k tokens** it forgot a critical security rule."
> "We traced the failure to **memory_manager.ts**."

## API Routes

| Route | Method | Description |
|-------|--------|-------------|
| `/api/simulate` | GET/POST | Run chaos simulation |
| `/api/analyze` | GET | Analyze PR-Sentry codebase structure |
| `/api/results` | GET | Historical simulation results |
| `/api/pr-sentry` | GET/POST | Proxy to PR-Sentry agent |

### PR-Sentry API

| Route | Method | Description |
|-------|--------|-------------|
| `/api/review` | POST | Run PR review (`useMock: true` for demo) |
| `/api/modules` | GET | Module list and dependency graph |
| `/api/mock-prs` | GET | Seed mock PRs for testing |
| `/api/webhook/github` | POST | GitHub PR webhook handler |

## Environment Variables

Copy `.env.example` files in each package:

```bash
cp pr-sentry/.env.example pr-sentry/.env
cp cortexlens/.env.example cortexlens/.env.local
```

| Variable | Required | Description |
|----------|----------|-------------|
| `ANTHROPIC_API_KEY` | No | Enables Claude-powered analysis (falls back to local) |
| `COMPOSIO_API_KEY` | No | GitHub/Slack via Composio |
| `GITHUB_TOKEN` | No | Real GitHub issue/comment creation |
| `SLACK_WEBHOOK_URL` | No | Real Slack notifications |
| `PR_SENTRY_URL` | No | PR-Sentry URL (default: `http://localhost:4000`) |
| `OPENLIT_ENABLED` | No | Enable OpenLIT observability |

## Mock Data

The system works fully offline with realistic mock data:
- 5 seed PRs (SQL injection, auth bypass, schema migration, docs, hardcoded secrets)
- Pre-computed chaos simulation with failure at 58k tokens
- Simulated OpenLIT traces and tool execution logs

## Deployment

### Vercel (CortexLens)
```bash
cd cortexlens && vercel
```

### PR-Sentry
Deploy to any Node.js host (Railway, Render, Fly.io):
```bash
cd pr-sentry && npm run build && npm start
```

## Project Structure

```
├── pr-sentry/                 # System 1: Demo agent
│   └── src/
│       ├── modules/           # Modular agent architecture
│       │   ├── planner.ts
│       │   ├── memory_manager.ts
│       │   ├── tool_router.ts
│       │   ├── pr_analyzer.ts
│       │   ├── security_checker.ts
│       │   ├── slack_notifier.ts
│       │   └── issue_creator.ts
│       ├── data/mock-prs.ts
│       └── server.ts
│
├── cortexlens/                # System 2: Main product
│   └── src/
│       ├── app/               # Next.js pages & API routes
│       ├── components/        # UI components
│       └── lib/
│           ├── simulation/    # Chaos engine
│           ├── parser/        # Dependency parser
│           ├── openlit/       # Observability
│           └── clickhouse/    # Metrics store (JSON fallback)
│
└── package.json               # Monorepo root
```

## Integrations

- **Anthropic Claude** — PR analysis and summarization
- **Composio** — GitHub and Slack tool integrations
- **OpenLIT** — Token usage, tool calls, latency tracing
- **ClickHouse** — Metrics storage (local JSON fallback)

## License

MIT
