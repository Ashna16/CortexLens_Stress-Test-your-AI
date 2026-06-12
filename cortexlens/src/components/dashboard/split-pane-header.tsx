"use client";

import { Activity, Bot, Play, RefreshCw, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";

interface SplitPaneHeaderProps {
  mockPRIndex: number;
  onMockPRChange: (index: number) => void;
  running: boolean;
  hasResult: boolean;
  onRun: () => void;
  mockPRs: { index: number; title: string }[];
}

export function SplitPaneHeader({
  mockPRIndex,
  onMockPRChange,
  running,
  hasResult,
  onRun,
  mockPRs,
}: SplitPaneHeaderProps) {
  return (
    <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-zinc-800 bg-zinc-950/90 px-4 py-3">
      <div className="flex items-center gap-4">
        <h1 className="text-lg font-semibold text-zinc-50">Split View</h1>
        <div className="hidden items-center gap-2 text-xs text-zinc-500 sm:flex">
          <span className="flex items-center gap-1.5 rounded-md border border-violet-500/30 bg-violet-500/10 px-2 py-1 text-violet-300">
            <Activity className="h-3 w-3" />
            Stress Test
          </span>
          <span className="text-zinc-600">|</span>
          <span className="flex items-center gap-1.5 rounded-md border border-emerald-500/30 bg-emerald-500/10 px-2 py-1 text-emerald-300">
            <Bot className="h-3 w-3" />
            CortexLens Live
          </span>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <select
          value={mockPRIndex}
          onChange={(e) => onMockPRChange(Number(e.target.value))}
          disabled={running}
          className="max-w-[220px] rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-1.5 text-sm text-zinc-200"
        >
          {mockPRs.map((pr) => (
            <option key={pr.index} value={pr.index}>
              PR #{pr.index}: {pr.title}
            </option>
          ))}
        </select>
        {hasResult && (
          <Button variant="secondary" size="sm" onClick={onRun} disabled={running}>
            <RefreshCw className={`h-4 w-4 ${running ? "animate-spin" : ""}`} />
          </Button>
        )}
        <Button size="sm" onClick={onRun} disabled={running}>
          {running ? <Loader2 className="h-4 w-4 animate-spin" /> : <Play className="h-4 w-4" />}
          {running ? "Running…" : "Run Stress Test"}
        </Button>
      </div>
    </div>
  );
}
