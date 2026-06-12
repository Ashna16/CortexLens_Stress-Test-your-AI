"use client";

import { motion } from "framer-motion";
import { CheckCircle2, Circle, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

export interface WorkflowStep {
  id: string;
  label: string;
  status: "pending" | "running" | "complete" | "failed";
  detail?: string;
  timestamp?: string;
}

interface AgentWorkflowProps {
  steps: WorkflowStep[];
}

export function AgentWorkflow({ steps }: AgentWorkflowProps) {
  return (
    <div className="space-y-1">
      {steps.map((step, i) => (
        <motion.div
          key={step.id}
          initial={{ opacity: 0, x: -10 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: i * 0.15 }}
          className={cn(
            "flex items-start gap-3 rounded-lg p-3",
            step.status === "running" && "bg-violet-500/10 border border-violet-500/20",
            step.status === "complete" && "bg-emerald-500/5",
            step.status === "failed" && "bg-red-500/10 border border-red-500/20"
          )}
        >
          {step.status === "complete" && <CheckCircle2 className="mt-0.5 h-5 w-5 text-emerald-400 shrink-0" />}
          {step.status === "running" && <Loader2 className="mt-0.5 h-5 w-5 animate-spin text-violet-400 shrink-0" />}
          {step.status === "pending" && <Circle className="mt-0.5 h-5 w-5 text-zinc-600 shrink-0" />}
          {step.status === "failed" && <CheckCircle2 className="mt-0.5 h-5 w-5 text-red-400 shrink-0" />}
          <div className="min-w-0 flex-1">
            <p className="text-sm font-medium text-zinc-200">{step.label}</p>
            {step.detail && <p className="text-xs text-zinc-500 mt-0.5">{step.detail}</p>}
          </div>
          {step.timestamp && (
            <span className="text-xs text-zinc-600 font-mono shrink-0">{step.timestamp}</span>
          )}
        </motion.div>
      ))}
    </div>
  );
}
