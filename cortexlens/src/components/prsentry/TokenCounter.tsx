"use client";

import { formatTokens } from "@/lib/utils";

export function TokenCounter({ tokens }: { tokens: number }) {
  return (
    <span className="font-mono text-xs tabular-nums text-zinc-400">
      {formatTokens(tokens)} <span className="text-zinc-600">tokens</span>
    </span>
  );
}
