"use client";

import { Bot, Loader2, Terminal } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { PRSentryLiveRun } from "@/lib/types";

export function LiveSentryPanel({
  liveRun,
  loading,
}: {
  liveRun: PRSentryLiveRun | null;
  loading?: boolean;
}) {
  return (
    <Card className="flex h-full flex-col border-emerald-900/40 bg-zinc-900/60">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between gap-2">
          <CardTitle className="flex items-center gap-2 text-base text-zinc-100">
            <Bot className="h-4 w-4 text-emerald-400" />
            Live PR-Sentry Run
          </CardTitle>
          {liveRun?.available ? (
            <Badge variant="success">LIVE</Badge>
          ) : loading ? (
            <Badge variant="secondary">RUNNING</Badge>
          ) : (
            <Badge variant="error">OFFLINE</Badge>
          )}
        </div>
        <p className="text-xs text-zinc-500">
          Real agent execution on localhost:4000 — runs before the degradation curve
        </p>
      </CardHeader>
      <CardContent className="flex flex-1 flex-col gap-3">
        {loading && !liveRun?.available && (
          <div className="flex flex-1 flex-col items-center justify-center gap-2 py-8 text-zinc-500">
            <Loader2 className="h-6 w-6 animate-spin text-emerald-400" />
            <p className="text-sm">Calling PR-Sentry (Claude + Composio Slack)…</p>
          </div>
        )}

        {liveRun?.available && (
          <>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="rounded-md bg-zinc-950 px-2 py-1.5">
                <span className="text-zinc-500">PR</span>
                <p className="font-medium text-zinc-200">#{liveRun.prNumber}</p>
              </div>
              <div className="rounded-md bg-zinc-950 px-2 py-1.5">
                <span className="text-zinc-500">Risk</span>
                <p className="font-medium text-zinc-200">{liveRun.riskLevel?.toUpperCase() ?? "—"}</p>
              </div>
              <div className="rounded-md bg-zinc-950 px-2 py-1.5">
                <span className="text-zinc-500">Findings</span>
                <p className="font-medium text-zinc-200">{liveRun.findingsCount ?? 0}</p>
              </div>
              <div className="rounded-md bg-zinc-950 px-2 py-1.5">
                <span className="text-zinc-500">Slack</span>
                <p className="font-medium text-emerald-400">{liveRun.slackNotified ? "Sent" : "No"}</p>
              </div>
            </div>

            <div className="flex-1 overflow-hidden rounded-lg border border-zinc-800 bg-black/40">
              <div className="flex items-center gap-2 border-b border-zinc-800 px-3 py-2 text-xs text-zinc-500">
                <Terminal className="h-3.5 w-3.5" />
                execution log
              </div>
              <div className="max-h-64 overflow-y-auto p-3 font-mono text-[11px] leading-relaxed text-zinc-400">
                {(liveRun.executionLog ?? []).map((log, i) => (
                  <div key={`${log.module}-${i}`} className="mb-1">
                    <span className="text-emerald-500/80">[{log.module}]</span>{" "}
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
          </>
        )}

        {!loading && !liveRun?.available && (
          <p className="text-sm text-zinc-500">
            Start PR-Sentry with <code className="text-zinc-400">npm run dev:sentry</code>
          </p>
        )}
      </CardContent>
    </Card>
  );
}
