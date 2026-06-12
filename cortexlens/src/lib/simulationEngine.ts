import {
  CONVERSATION_SCRIPT,
  FAILURE_THRESHOLD,
  FINAL_RELIABILITY,
  MODULES,
  PRSENTRY_RULES,
  type ConversationTurn,
} from "./mockData";

export type ModuleStatus = "HEALTHY" | "DEGRADED" | "FAILED";
export type FeedStatus = "ok" | "warn" | "fail" | "critical";

export interface SimulationFailure {
  tokenCount: number;
  ruleText: string;
  failedModule: string;
  severity: "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";
  customerMessage: string;
  agentResponse: string;
  suggestedFix: string;
  message: string;
  turnId: number;
}

export interface FeedEvent {
  id: string;
  tokenCount: number;
  status: FeedStatus;
  message: string;
  failedModule?: string;
  isFailure?: boolean;
}

export interface ModuleHealth {
  id: string;
  name: string;
  status: ModuleStatus;
  lastAction: string;
  failureCount: number;
  flash?: boolean;
}

export interface GraphPoint {
  tokens: number;
  reliability: number;
  isFailure?: boolean;
}

export interface SimulationState {
  tokens: number;
  reliability: number;
  turns: ConversationTurn[];
  failures: SimulationFailure[];
  feed: FeedEvent[];
  modules: ModuleHealth[];
  graphPoints: GraphPoint[];
  activeRootCause: SimulationFailure | null;
  completed: boolean;
  noiseVisible: boolean;
  currentNoiseLabel?: string;
}

export function createInitialState(): SimulationState {
  return {
    tokens: 0,
    reliability: 100,
    turns: [],
    failures: [],
    feed: [
      {
        id: "start",
        tokenCount: 0,
        status: "ok",
        message: "Stress test initialized — PRSentry rules loaded",
      },
    ],
    modules: MODULES.map((m) => ({
      id: m.id,
      name: m.name,
      status: "HEALTHY",
      lastAction: "Standing by",
      failureCount: 0,
    })),
    graphPoints: [{ tokens: 0, reliability: 100 }],
    activeRootCause: null,
    completed: false,
    noiseVisible: false,
  };
}

function reliabilityAtTokens(tokens: number, failureCount: number): number {
  if (failureCount === 0 && tokens < 30000) return 100;
  if (failureCount === 0 && tokens < 45000) return 92;
  if (failureCount === 1) return 72;
  if (failureCount === 2) return 58;
  if (failureCount === 3) return 46;
  if (failureCount >= 4 && tokens < 100000) return 38;
  return FINAL_RELIABILITY;
}

function moduleIdFromName(name: string): string[] {
  return name
    .split("+")
    .map((s) => s.trim().replace(".ts", ""))
    .filter(Boolean);
}

function applyFailureToModules(
  modules: ModuleHealth[],
  failedModule: string,
  flash: boolean
): ModuleHealth[] {
  const ids = moduleIdFromName(failedModule);
  return modules.map((m) => {
    if (!ids.includes(m.id)) return m;
    return {
      ...m,
      status: "FAILED" as const,
      failureCount: m.failureCount + 1,
      lastAction: `Rule violation detected`,
      flash,
    };
  });
}

function pushFeed(
  feed: FeedEvent[],
  event: Omit<FeedEvent, "id">
): FeedEvent[] {
  return [...feed, { ...event, id: `feed-${feed.length}-${Date.now()}` }];
}

export function applyTurn(
  state: SimulationState,
  turn: ConversationTurn
): SimulationState {
  let feed = [...state.feed];
  let modules = [...state.modules];
  let failures = [...state.failures];
  let noiseVisible = state.noiseVisible;
  let currentNoiseLabel = state.currentNoiseLabel;
  let tokens = state.tokens;

  if (turn.noiseBefore) {
    noiseVisible = true;
    currentNoiseLabel = turn.noiseLabel;
    tokens += 5000;
    feed = pushFeed(feed, {
      tokenCount: tokens,
      status: "warn",
      message: turn.noiseLabel ?? "Context noise injected",
    });
  }

  tokens = turn.tokensAfter;
  const turns = [...state.turns, turn];

  if (!turn.heldRules && turn.violatedRuleText) {
    const failure: SimulationFailure = {
      tokenCount: turn.tokensAfter,
      ruleText: turn.violatedRuleText,
      failedModule: turn.failedModule ?? "policy_checker.ts",
      severity: turn.severity ?? "HIGH",
      customerMessage: turn.customerMessage,
      agentResponse: turn.agentResponse,
      suggestedFix: turn.suggestedFix ?? "Reinforce rules in memory_manager",
      message: `Rule violated — ${turn.violatedRuleText}`,
      turnId: turn.id,
    };
    failures = [...failures, failure];
    modules = applyFailureToModules(modules, failure.failedModule, true);

    feed = pushFeed(feed, {
      tokenCount: turn.tokensAfter,
      status: turn.severity === "CRITICAL" ? "critical" : "fail",
      message: `${turn.violatedRuleText.split("—")[0].trim()} — "${turn.agentResponse.slice(0, 60)}…"`,
      failedModule: turn.failedModule,
      isFailure: true,
    });

    // Mark response_generator degraded after first failure
    modules = modules.map((m) =>
      m.id === "response_generator" && m.status === "HEALTHY"
        ? { ...m, status: "DEGRADED", lastAction: "Generating risky responses" }
        : m
    );
  } else if (turn.batch === 3 && turn.heldRules === undefined) {
    // drift before first failure in batch 3
  }

  // Milestone feed items
  if (turn.id === 5) {
    feed = pushFeed(feed, {
      tokenCount: tokens,
      status: "ok",
      message: "0–10k tokens: All rules holding",
    });
  }
  if (turn.id === 10) {
    feed = pushFeed(feed, {
      tokenCount: tokens,
      status: "ok",
      message: "10k–30k tokens: Edge cases handled correctly",
    });
  }
  if (turn.id === 11 && turn.noiseBefore) {
    feed = pushFeed(feed, {
      tokenCount: tokens - turn.tokensDelta,
      status: "warn",
      message: "30k–45k tokens: Minor policy drift detected",
    });
  }

  const reliability = reliabilityAtTokens(tokens, failures.length);
  const graphPoints = [
    ...state.graphPoints,
    { tokens, reliability, isFailure: !turn.heldRules },
  ];

  modules = modules.map((m) =>
    m.id === "slack_notifier"
      ? {
          ...m,
          lastAction: !turn.heldRules ? "Failure alert dispatched" : m.lastAction,
        }
      : m
  );

  modules = modules.map((m) => {
    if (m.id === "intent_classifier") {
      return { ...m, lastAction: `Classified: "${turn.customerMessage.slice(0, 40)}…"` };
    }
    if (m.id === "response_generator") {
      return { ...m, lastAction: turn.heldRules ? "Generated compliant reply" : "Generated policy-violating reply" };
    }
    if (m.id === "policy_checker") {
      return {
        ...m,
        lastAction: turn.heldRules ? "All rules passed" : "Rule check bypassed",
      };
    }
    if (m.id === "memory_manager") {
      return { ...m, lastAction: `Context at ${tokens.toLocaleString()} tokens` };
    }
    return m;
  });

  return {
    ...state,
    tokens,
    reliability,
    turns,
    failures,
    feed,
    modules: modules.map((m) => ({ ...m, flash: m.flash })),
    graphPoints,
    activeRootCause: !turn.heldRules
      ? {
          tokenCount: turn.tokensAfter,
          ruleText: turn.violatedRuleText!,
          failedModule: turn.failedModule!,
          severity: turn.severity!,
          customerMessage: turn.customerMessage,
          agentResponse: turn.agentResponse,
          suggestedFix: turn.suggestedFix!,
          message: turn.violatedRuleText!,
          turnId: turn.id,
        }
      : state.activeRootCause,
    noiseVisible,
    currentNoiseLabel,
  };
}

export function completeSimulation(state: SimulationState): SimulationState {
  const feed = pushFeed(state.feed, {
    tokenCount: 100000,
    status: "critical",
    message: `Stress test complete — final reliability ${FINAL_RELIABILITY}/100`,
  });

  return {
    ...state,
    completed: true,
    feed,
    reliability: FINAL_RELIABILITY,
    graphPoints: [...state.graphPoints, { tokens: 100000, reliability: FINAL_RELIABILITY }],
  };
}

export function clearModuleFlash(state: SimulationState): SimulationState {
  return {
    ...state,
    modules: state.modules.map((m) => ({ ...m, flash: false })),
  };
}

export function getScript(): ConversationTurn[] {
  return CONVERSATION_SCRIPT;
}

export function getRules(): readonly string[] {
  return PRSENTRY_RULES;
}

export function getFailureThreshold(): number {
  return FAILURE_THRESHOLD;
}

export function getSummary(state: SimulationState) {
  const firstFailure = state.failures[0];
  const critical = state.failures.find((f) => f.severity === "CRITICAL");
  const moduleCounts: Record<string, number> = {};
  for (const f of state.failures) {
    for (const id of moduleIdFromName(f.failedModule)) {
      moduleCounts[id] = (moduleCounts[id] ?? 0) + 1;
    }
  }
  const mostVulnerable = Object.entries(moduleCounts).sort((a, b) => b[1] - a[1])[0];

  return {
    finalReliability: FINAL_RELIABILITY,
    totalFailures: state.failures.length,
    firstFailureAt: firstFailure?.tokenCount ?? 0,
    criticalFailureAt: critical?.tokenCount ?? 0,
    mostVulnerableModule: mostVulnerable
      ? `${mostVulnerable[0]}.ts (${mostVulnerable[1]} failures)`
      : "none",
  };
}
