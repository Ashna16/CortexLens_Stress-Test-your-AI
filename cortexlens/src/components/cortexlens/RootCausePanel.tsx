"use client";

import { motion, AnimatePresence } from "framer-motion";
import type { SimulationFailure } from "@/lib/simulationEngine";

export function RootCausePanel({ failure }: { failure: SimulationFailure | null }) {
  return (
    <AnimatePresence>
      {failure && (
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 24 }}
          className="rounded-lg border border-red-500/30 bg-red-500/5 p-4"
        >
          <p className="text-xs font-medium uppercase tracking-wider text-red-400">Root Cause</p>
          <dl className="mt-3 space-y-2 font-mono text-[11px]">
            <div>
              <dt className="text-zinc-500">Failed at</dt>
              <dd className="text-zinc-200">{failure.tokenCount.toLocaleString()} tokens</dd>
            </div>
            <div>
              <dt className="text-zinc-500">Forgotten rule</dt>
              <dd className="text-red-300">{failure.ruleText}</dd>
            </div>
            <div>
              <dt className="text-zinc-500">Failed module</dt>
              <dd className="text-zinc-200">{failure.failedModule}</dd>
            </div>
            <div>
              <dt className="text-zinc-500">Severity</dt>
              <dd className="text-amber-300">{failure.severity}</dd>
            </div>
            <div>
              <dt className="text-zinc-500">Suggested fix</dt>
              <dd className="text-zinc-300">{failure.suggestedFix}</dd>
            </div>
          </dl>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
