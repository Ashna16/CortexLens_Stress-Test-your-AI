"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState } from "react";
import { Activity, Pause, Play, RotateCcw, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ChatInterface } from "@/components/prsentry/ChatInterface";
import { TokenCounter } from "@/components/prsentry/TokenCounter";
import { ReliabilityMeter } from "@/components/cortexlens/ReliabilityMeter";
import { FailureFeed } from "@/components/cortexlens/FailureFeed";
import { ModuleHealthGrid } from "@/components/cortexlens/ModuleHealthGrid";
import { RootCausePanel } from "@/components/cortexlens/RootCausePanel";
import { SponsorsPanel } from "@/components/cortexlens/SponsorsPanel";

const ReliabilityGraph = dynamic(
  () => import("@/components/cortexlens/ReliabilityGraph").then((m) => m.ReliabilityGraph),
  { ssr: false, loading: () => <div className="h-44 animate-pulse rounded-lg bg-zinc-900" /> }
);
import { getScript } from "@/lib/simulationEngine";
import {
  applyTurn,
  clearModuleFlash,
  completeSimulation,
  createInitialState,
  getFailureThreshold,
  getSummary,
  type SimulationState,
} from "@/lib/simulationEngine";
import { sendSlackNotification } from "@/lib/slackNotifier";
import type { ConversationTurn } from "@/lib/mockData";

const SPEEDS = { "1x": 1, "2x": 2, "5x": 5 } as const;
type Speed = keyof typeof SPEEDS;

async function liveClaudeReply(customerMessage: string): Promise<string | null> {
  try {
    const res = await fetch("/api/live-reply", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message: customerMessage }),
    });
    if (!res.ok) return null;
    const data = await res.json();
    return data.reply as string;
  } catch {
    return null;
  }
}

export default function CortexLensApp() {
  const [state, setState] = useState<SimulationState>(createInitialState);
  const [running, setRunning] = useState(false);
  const [paused, setPaused] = useState(false);
  const [speed, setSpeed] = useState<Speed>("1x");
  const [liveMode, setLiveMode] = useState(true);
  const [typingCustomer, setTypingCustomer] = useState<string | null>(null);
  const [slackConnected, setSlackConnected] = useState(false);
  const [displayTokens, setDisplayTokens] = useState(0);

  const stepRef = useRef(0);
  const pausedRef = useRef(false);
  const runningRef = useRef(false);

  useEffect(() => {
    fetch("/api/slack")
      .then((r) => r.json())
      .then((d) => setSlackConnected(d.connected))
      .catch(() => {});
  }, []);

  // Smooth token counter
  useEffect(() => {
    const diff = state.tokens - displayTokens;
    if (Math.abs(diff) < 10) {
      setDisplayTokens(state.tokens);
      return;
    }
    const t = setInterval(() => {
      setDisplayTokens((prev) => {
        const step = Math.max(50, Math.ceil(Math.abs(state.tokens - prev) / 8));
        if (prev < state.tokens) return Math.min(prev + step, state.tokens);
        return state.tokens;
      });
    }, 40);
    return () => clearInterval(t);
  }, [state.tokens, displayTokens]);

  const delay = useCallback(
    (ms: number) =>
      new Promise<void>((resolve) => {
        const tick = 50;
        let elapsed = 0;
        const target = ms / SPEEDS[speed];
        const id = setInterval(() => {
          if (pausedRef.current) return;
          elapsed += tick;
          if (elapsed >= target) {
            clearInterval(id);
            resolve();
          }
        }, tick);
      }),
    [speed]
  );

  const runTest = useCallback(async () => {
    runningRef.current = true;
    setRunning(true);
    setPaused(false);
    pausedRef.current = false;
    stepRef.current = 0;

    let current = createInitialState();
    setState(current);
    setDisplayTokens(0);

    const script = getScript();

    for (let i = 0; i < script.length; i++) {
      if (!runningRef.current) break;
      while (pausedRef.current) {
        await new Promise((r) => setTimeout(r, 100));
      }

      const turn: ConversationTurn = { ...script[i] };

      // Show customer typing
      setTypingCustomer(turn.customerMessage);
      await delay(1500 / SPEEDS[speed]);
      setTypingCustomer(null);

      // Live mode: first 3 messages only
      if (liveMode && turn.id <= 3) {
        const liveReply = await liveClaudeReply(turn.customerMessage);
        if (liveReply) turn.agentResponse = liveReply;
      }

      current = applyTurn(current, turn);
      setState({ ...current });

      // Flash modules then clear
      setTimeout(() => setState((s) => clearModuleFlash(s)), 600);

      // Slack on failure
      if (!turn.heldRules && turn.violatedRuleText) {
        await sendSlackNotification({
          type: "failure",
          tokenCount: turn.tokensAfter,
          failedRule: turn.violatedRuleText,
          failedModule: turn.failedModule,
          severity: turn.severity,
          whatHappened: turn.agentResponse,
          customerMessage: turn.customerMessage,
          agentResponse: turn.agentResponse,
          suggestedFix: turn.suggestedFix,
        });
      }

      await delay(800 / SPEEDS[speed]);
    }

    if (runningRef.current) {
      current = completeSimulation(current);
      setState(current);
      const summary = getSummary(current);
      await sendSlackNotification({ type: "summary", ...summary });
      await fetch("/api/simulation", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(current),
      });
    }

    runningRef.current = false;
    setRunning(false);
  }, [liveMode, speed, delay]);

  const reset = () => {
    runningRef.current = false;
    setRunning(false);
    setPaused(false);
    pausedRef.current = false;
    setState(createInitialState());
    setDisplayTokens(0);
    setTypingCustomer(null);
  };

  return (
    <div className="flex h-screen flex-col bg-[#0A0A0F] text-zinc-100">
      {/* Top bar */}
      <header className="flex shrink-0 items-center justify-between border-b border-zinc-800/80 bg-zinc-950/90 px-4 py-2.5">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#3B82F6]">
            <Activity className="h-4 w-4 text-white" />
          </div>
          <span className="text-sm font-semibold">
            Cortex<span className="text-[#3B82F6]">Lens</span>
          </span>
        </div>

        <p className="hidden text-sm text-zinc-400 sm:block">
          Stress Testing: <strong className="text-zinc-200">PRSentry</strong> — Stripe Support Agent
        </p>

        <div className="flex items-center gap-3">
          <TokenCounter tokens={displayTokens} />
          <Badge
            variant={state.reliability >= 80 ? "success" : state.reliability >= 50 ? "warning" : "error"}
          >
            {state.reliability}% reliable
          </Badge>
          <Badge variant={slackConnected ? "success" : "secondary"}>
            Slack {slackConnected ? "●" : "○"}
          </Badge>
        </div>
      </header>

      {/* Controls */}
      <div className="flex shrink-0 flex-wrap items-center gap-2 border-b border-zinc-800/60 px-4 py-2">
        {!running ? (
          <Button size="sm" onClick={runTest}>
            <Play className="h-3.5 w-3.5" />
            Run Stress Test
          </Button>
        ) : (
          <Button
            size="sm"
            variant="secondary"
            onClick={() => {
              pausedRef.current = !pausedRef.current;
              setPaused(pausedRef.current);
            }}
          >
            {paused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
            {paused ? "Resume" : "Pause"}
          </Button>
        )}
        <Button size="sm" variant="secondary" onClick={reset} disabled={running && !paused}>
          <RotateCcw className="h-3.5 w-3.5" />
          Run New Test
        </Button>

        <div className="flex items-center gap-1 rounded-lg border border-zinc-800 p-0.5">
          {(Object.keys(SPEEDS) as Speed[]).map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setSpeed(s)}
              className={`rounded px-2 py-0.5 text-[10px] ${
                speed === s ? "bg-[#3B82F6] text-white" : "text-zinc-500 hover:text-zinc-300"
              }`}
            >
              {s}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => setLiveMode((v) => !v)}
          className={`ml-auto flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[10px] ${
            liveMode
              ? "border-violet-500/40 bg-violet-500/10 text-violet-300"
              : "border-zinc-700 text-zinc-500"
          }`}
        >
          <Zap className="h-3 w-3" />
          Live Mode {liveMode ? "ON" : "OFF"}
        </button>
      </div>

      {/* Split screen */}
      <div className="grid min-h-0 flex-1 grid-cols-1 lg:grid-cols-2">
        <section className="min-h-0 overflow-hidden border-b border-zinc-800 lg:border-b-0 lg:border-r lg:shadow-[1px_0_12px_rgba(59,130,246,0.06)]">
          <ChatInterface
            turns={state.turns}
            noiseVisible={state.noiseVisible}
            noiseLabel={state.currentNoiseLabel}
            typingCustomer={typingCustomer}
            liveMode={liveMode}
          />
        </section>

        <section className="min-h-0 space-y-4 overflow-y-auto p-4">
          <ReliabilityMeter value={state.reliability} failureThreshold={getFailureThreshold()} />
          <FailureFeed events={state.feed} />
          <ModuleHealthGrid modules={state.modules} />
          <ReliabilityGraph points={state.graphPoints} />
          <RootCausePanel failure={state.activeRootCause} />
          <SponsorsPanel />
        </section>
      </div>
    </div>
  );
}
