"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import type { ToolTrace } from "@/lib/types";
import { cn } from "@/lib/utils";

interface ToolTracePanelProps {
  traces: ToolTrace[];
}

const statusBadge = {
  success: "success" as const,
  failed: "error" as const,
  skipped: "secondary" as const,
  wrong_order: "warning" as const,
};

export function ToolTracePanel({ traces }: ToolTracePanelProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Tool Execution Trace</CardTitle>
        <p className="text-sm text-zinc-400">From the live PR-Sentry agent run (real timings)</p>
      </CardHeader>
      <CardContent>
        <div className="space-y-2">
          {traces.map((trace, i) => (
            <div
              key={i}
              className={cn(
                "flex items-center gap-3 rounded-lg border p-3 transition-colors",
                trace.status === "failed" || trace.status === "wrong_order"
                  ? "border-red-500/30 bg-red-500/5"
                  : "border-zinc-800 bg-zinc-800/30"
              )}
            >
              <div className="flex h-8 w-8 items-center justify-center rounded-md bg-zinc-800 font-mono text-xs text-zinc-400">
                {i + 1}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="font-medium text-zinc-200">{trace.tool}</span>
                  <Badge variant={statusBadge[trace.status]}>{trace.status.replace("_", " ")}</Badge>
                </div>
                <p className="text-xs text-zinc-500">{trace.module} · {trace.latencyMs}ms</p>
                {trace.details && (
                  <p className="mt-0.5 truncate text-xs text-zinc-400">{trace.details}</p>
                )}
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
