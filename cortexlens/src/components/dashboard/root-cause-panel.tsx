"use client";

import { motion } from "framer-motion";
import { AlertOctagon, Lightbulb, FileCode } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import type { FailureReport } from "@/lib/types";
import { formatTokens } from "@/lib/utils";

interface RootCausePanelProps {
  failures: FailureReport[];
  selectedIndex?: number;
}

const severityVariant = {
  low: "secondary" as const,
  medium: "warning" as const,
  high: "error" as const,
  critical: "error" as const,
};

export function RootCausePanel({ failures, selectedIndex = 0 }: RootCausePanelProps) {
  const failure = failures[selectedIndex] ?? failures[0];
  if (!failure) return null;

  return (
    <Card className="border-red-500/20">
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2">
            <AlertOctagon className="h-5 w-5 text-red-400" />
            Root Cause Analysis
          </CardTitle>
          <Badge variant={severityVariant[failure.severity]}>{failure.severity}</Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <motion.div
          key={failure.failed_at_tokens}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="space-y-4"
        >
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-lg bg-zinc-800/50 p-3">
              <p className="text-xs text-zinc-500">Failed at</p>
              <p className="font-mono text-lg font-semibold text-red-400">
                {formatTokens(failure.failed_at_tokens)} tokens
              </p>
            </div>
            <div className="rounded-lg bg-zinc-800/50 p-3">
              <p className="text-xs text-zinc-500">Failed module</p>
              <p className="flex items-center gap-1.5 font-mono text-sm font-semibold text-zinc-200">
                <FileCode className="h-4 w-4 text-violet-400" />
                {failure.failed_module}
              </p>
            </div>
          </div>

          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-zinc-500">Forgotten Rule</p>
            <p className="mt-1 text-sm text-amber-300">{failure.forgotten_rule}</p>
          </div>

          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-zinc-500">Wrong Tool / Action</p>
            <p className="mt-1 text-sm text-zinc-300">{failure.wrong_tool_used}</p>
          </div>

          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-zinc-500">Reason</p>
            <p className="mt-1 text-sm leading-relaxed text-zinc-400">{failure.reason}</p>
          </div>

          <div className="rounded-lg border border-emerald-500/20 bg-emerald-500/5 p-4">
            <p className="flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-emerald-400">
              <Lightbulb className="h-3.5 w-3.5" />
              Suggested Fix
            </p>
            <p className="mt-2 text-sm leading-relaxed text-zinc-300">{failure.suggested_fix}</p>
          </div>
        </motion.div>
      </CardContent>
    </Card>
  );
}
