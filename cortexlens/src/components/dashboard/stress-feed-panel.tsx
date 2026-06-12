"use client";

import { useEffect, useRef } from "react";
import { Bot, Loader2, Terminal, AlertTriangle } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export interface AgentLogLine {
  module: string;
  action: string;
  status: string;
  durationMs?: number;
  tokenCount?: number;
}

interface StressFeedPanelProps {
  contextBuffer: string;
  agentLogs: AgentLogLine[];
  currentStage: { tokenCount: number; label: string } | null;
  stageStatus?: "pass" | "minor_drift" | "failure" | "critical";
  running: boolean;
  failureMessage?: string;
}

export function StressFeedPanel({
  contextBuffer,
  agentLogs,
  currentStage,
  stageStatus,
  running,
  failureMessage,
}: StressFeedPanelProps) {
  const contextRef = useRef<HTMLDivElement>(null);
  const logsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    contextRef.current?.scrollTo({ top: contextRef.current.scrollHeight });
  }, [contextBuffer]);

  useEffect(() => {
    logsRef.current?.scrollTo({ top: logsRef.current.scrollHeight });
  }, [agentLogs]);

  const isFailing = stageStatus === "failure" || stageStatus === "critical";

  return (
    <Card className="flex h-full flex-col border-violet-900/40 bg-zinc-900/60">
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between gap-2">
          <CardTitle className="flex items-center gap-2 text-base text-zinc-100">
            <Bot className="h-4 w-4 text-violet-400" />
            PR-Sentry — stress input
          </CardTitle>
          {running ? (
            <Badge variant="secondary">
              <Loader2 className="mr-1 inline h-3 w-3 animate-spin" />
              {currentStage ? `@ ${currentStage.label}` : "starting"}
            </Badge>
          ) : isFailing ? (
            <Badge variant="error">FAILURE</Badge>
          ) : currentStage ? (
            <Badge variant="success">@ {currentStage.label}</Badge>
          ) : null}
        </div>
        <p className="text-xs text-zinc-500">
          Autonomous PR review agent — receives injected context, then analyzes, scans, notifies
        </p>
      </CardHeader>
      <CardContent className="flex min-h-0 flex-1 flex-col gap-3">
        {failureMessage && (
          <div className="flex items-start gap-2 rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-200">
            <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            {failureMessage}
          </div>
        )}

        <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-lg border border-zinc-800 bg-black/50">
          <div className="border-b border-zinc-800 px-3 py-1.5 text-[10px] uppercase tracking-wider text-violet-400/80">
            memory_manager.ts — context injection
            {currentStage && (
              <span className="ml-2 text-zinc-500">
                ({currentStage.tokenCount.toLocaleString()} tokens)
              </span>
            )}
          </div>
          <div
            ref={contextRef}
            className="max-h-36 flex-1 overflow-y-auto p-3 font-mono text-[10px] leading-relaxed text-violet-200/90"
          >
            {contextBuffer || (
              <span className="text-zinc-600">Waiting for context injection…</span>
            )}
            {running && (
              <span className="ml-0.5 inline-block h-3 w-1.5 animate-pulse bg-violet-400" />
            )}
          </div>
        </div>

        <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-lg border border-zinc-800 bg-black/40">
          <div className="flex items-center gap-2 border-b border-zinc-800 px-3 py-1.5 text-[10px] uppercase tracking-wider text-emerald-500/80">
            <Terminal className="h-3 w-3" />
            agent pipeline
          </div>
          <div
            ref={logsRef}
            className="flex-1 overflow-y-auto p-3 font-mono text-[11px] leading-relaxed"
          >
            {agentLogs.length === 0 && running && (
              <p className="text-zinc-600">Calling PR-Sentry modules…</p>
            )}
            {agentLogs.map((log, i) => (
              <div key={`${log.module}-${i}`} className="mb-1">
                <span className="text-violet-400/90">[{log.module}]</span>{" "}
                <span className="text-zinc-300">{log.action}</span>{" "}
                <span
                  className={
                    log.status === "success"
                      ? "text-emerald-400"
                      : log.status === "skipped"
                        ? "text-zinc-500"
                        : "text-red-400"
                  }
                >
                  — {log.status}
                </span>
                {log.durationMs != null && (
                  <span className="text-zinc-600"> ({log.durationMs}ms)</span>
                )}
              </div>
            ))}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
