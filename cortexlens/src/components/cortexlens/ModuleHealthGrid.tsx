"use client";

import { motion } from "framer-motion";
import type { ModuleHealth } from "@/lib/simulationEngine";
import { cn } from "@/lib/utils";

export function ModuleHealthGrid({ modules }: { modules: ModuleHealth[] }) {
  const statusColor = (s: ModuleHealth["status"]) =>
    s === "HEALTHY"
      ? "border-emerald-500/30 bg-emerald-500/5"
      : s === "DEGRADED"
        ? "border-amber-500/30 bg-amber-500/5"
        : "border-red-500/40 bg-red-500/10";

  const statusLabel = (s: ModuleHealth["status"]) =>
    s === "HEALTHY" ? "text-emerald-400" : s === "DEGRADED" ? "text-amber-400" : "text-red-400";

  return (
    <div>
      <p className="mb-2 text-xs font-medium uppercase tracking-wider text-zinc-500">
        Module Health
      </p>
      <div className="grid grid-cols-2 gap-2">
        {modules.map((m) => (
          <motion.div
            key={m.id}
            animate={m.flash ? { boxShadow: ["0 0 0px red", "0 0 12px red", "0 0 0px red"] } : {}}
            transition={{ duration: 0.5 }}
            className={cn("rounded-lg border p-2.5", statusColor(m.status))}
          >
            <p className="font-mono text-[10px] text-zinc-300">{m.name}</p>
            <p className={cn("mt-0.5 text-[10px] font-semibold", statusLabel(m.status))}>
              {m.status}
            </p>
            <p className="mt-1 truncate text-[9px] text-zinc-500">{m.lastAction}</p>
            {m.failureCount > 0 && (
              <p className="mt-0.5 text-[9px] text-red-400">{m.failureCount} failure(s)</p>
            )}
          </motion.div>
        ))}
      </div>
    </div>
  );
}
