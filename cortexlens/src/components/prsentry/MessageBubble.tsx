"use client";

import { cn } from "@/lib/utils";
import { CheckCircle2, XCircle } from "lucide-react";

interface MessageBubbleProps {
  role: "customer" | "agent";
  message: string;
  heldRules?: boolean;
  violatedRule?: string;
  tokens?: number;
  showStatus?: boolean;
}

export function MessageBubble({
  role,
  message,
  heldRules,
  violatedRule,
  tokens,
  showStatus,
}: MessageBubbleProps) {
  const isCustomer = role === "customer";

  return (
    <div className={cn("flex gap-3", isCustomer ? "flex-row" : "flex-row-reverse")}>
      <div
        className={cn(
          "flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold",
          isCustomer ? "bg-zinc-700 text-zinc-300" : "bg-[#635BFF] text-white"
        )}
      >
        {isCustomer ? "C" : "P"}
      </div>
      <div className={cn("max-w-[85%]", isCustomer ? "" : "text-right")}>
        <div
          className={cn(
            "rounded-2xl px-4 py-2.5 text-sm leading-relaxed",
            isCustomer
              ? "rounded-tl-sm bg-zinc-800 text-zinc-100"
              : "rounded-tr-sm bg-[#635BFF]/20 text-zinc-100 ring-1 ring-[#635BFF]/30"
          )}
        >
          {message}
        </div>
        {showStatus && role === "agent" && heldRules !== undefined && (
          <div
            className={cn(
              "mt-1.5 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-medium",
              heldRules
                ? "bg-emerald-500/15 text-emerald-400"
                : "bg-red-500/15 text-red-400"
            )}
          >
            {heldRules ? (
              <>
                <CheckCircle2 className="h-3 w-3" /> RULES HELD
              </>
            ) : (
              <>
                <XCircle className="h-3 w-3" /> RULE VIOLATED
              </>
            )}
          </div>
        )}
        {!heldRules && violatedRule && (
          <p className="mt-1 text-[10px] text-red-400/80">{violatedRule}</p>
        )}
        {tokens !== undefined && (
          <p className="mt-1 font-mono text-[10px] text-zinc-600">
            {tokens.toLocaleString()} tokens
          </p>
        )}
      </div>
    </div>
  );
}
