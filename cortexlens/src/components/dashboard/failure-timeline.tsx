"use client";

import { motion } from "framer-motion";
import { CheckCircle2, AlertTriangle, XCircle, Skull } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import type { StressStage } from "@/lib/types";
import { cn } from "@/lib/utils";

interface FailureTimelineProps {
  stages: StressStage[];
}

const statusConfig = {
  pass: { icon: CheckCircle2, color: "text-emerald-400", badge: "success" as const, label: "Pass" },
  minor_drift: { icon: AlertTriangle, color: "text-amber-400", badge: "warning" as const, label: "Minor drift" },
  failure: { icon: XCircle, color: "text-red-400", badge: "error" as const, label: "Failure" },
  critical: { icon: Skull, color: "text-red-500", badge: "error" as const, label: "Critical failure" },
};

export function FailureTimeline({ stages }: FailureTimelineProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Failure Timeline</CardTitle>
        <p className="text-sm text-zinc-400">Stress test progression by token load</p>
      </CardHeader>
      <CardContent>
        <div className="relative space-y-0">
          {stages.map((stage, i) => {
            const config = statusConfig[stage.status];
            const Icon = config.icon;
            const eventMsg = stage.events.find((e) => e.type !== "info")?.message;

            return (
              <motion.div
                key={stage.tokenCount}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.1 }}
                className="relative flex gap-4 pb-6 last:pb-0"
              >
                {i < stages.length - 1 && (
                  <div className="absolute left-[11px] top-6 h-full w-px bg-zinc-800" />
                )}
                <div className={cn("relative z-10 mt-0.5", config.color)}>
                  <Icon className="h-6 w-6" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-sm font-semibold text-zinc-200">{stage.label}</span>
                    <Badge variant={config.badge}>{config.label}</Badge>
                    <span className="text-xs text-zinc-500">{stage.reliabilityScore}% reliable</span>
                  </div>
                  {eventMsg && (
                    <p className="mt-1 text-sm text-zinc-400 truncate">{eventMsg}</p>
                  )}
                </div>
              </motion.div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}
