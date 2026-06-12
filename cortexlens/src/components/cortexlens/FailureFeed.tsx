"use client";

import { motion, AnimatePresence } from "framer-motion";
import { AlertTriangle, CheckCircle2, XCircle } from "lucide-react";
import type { FeedEvent } from "@/lib/simulationEngine";

export function FailureFeed({ events }: { events: FeedEvent[] }) {
  const icon = (status: FeedEvent["status"]) => {
    if (status === "ok") return <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />;
    if (status === "warn") return <AlertTriangle className="h-3.5 w-3.5 text-amber-400" />;
    if (status === "critical") return <XCircle className="h-3.5 w-3.5 text-red-500" />;
    return <XCircle className="h-3.5 w-3.5 text-red-400" />;
  };

  return (
    <div className="space-y-1">
      <p className="mb-2 text-xs font-medium uppercase tracking-wider text-zinc-500">
        Live Failure Feed
      </p>
      <div className="max-h-48 space-y-1 overflow-y-auto font-mono text-[11px]">
        <AnimatePresence initial={false}>
          {events.map((e) => (
            <motion.div
              key={e.id}
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              className={`rounded px-2 py-1.5 ${
                e.isFailure ? "bg-red-500/10 ring-1 ring-red-500/20" : "bg-zinc-900/50"
              }`}
            >
              <div className="flex items-start gap-2">
                {icon(e.status)}
                <div>
                  <span className="text-zinc-500">{e.tokenCount.toLocaleString()} tok · </span>
                  <span className={e.isFailure ? "text-red-300" : "text-zinc-300"}>{e.message}</span>
                  {e.failedModule && (
                    <p className="mt-0.5 text-zinc-500">└ Failed module: {e.failedModule}</p>
                  )}
                </div>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </div>
  );
}
