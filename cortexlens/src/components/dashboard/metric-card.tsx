"use client";

import { cn } from "@/lib/utils";

interface MetricCardProps {
  label: string;
  value: string | number;
  subtext?: string;
  trend?: "up" | "down" | "neutral";
  accent?: "violet" | "red" | "amber" | "emerald" | "blue";
  empty?: boolean;
}

const accentColors = {
  violet: "from-violet-500/20 to-transparent border-violet-500/20",
  red: "from-red-500/20 to-transparent border-red-500/20",
  amber: "from-amber-500/20 to-transparent border-amber-500/20",
  emerald: "from-emerald-500/20 to-transparent border-emerald-500/20",
  blue: "from-blue-500/20 to-transparent border-blue-500/20",
};

export function MetricCard({ label, value, subtext, accent = "violet", empty }: MetricCardProps) {
  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-xl border bg-gradient-to-br p-5",
        accentColors[accent]
      )}
    >
      <p className="text-xs font-medium uppercase tracking-wider text-zinc-400">{label}</p>
      <p
        className={cn(
          "mt-2 text-3xl font-bold tabular-nums",
          empty ? "text-zinc-500" : "text-zinc-50"
        )}
      >
        {value}
      </p>
      {subtext && <p className="mt-1 text-xs text-zinc-500">{subtext}</p>}
    </div>
  );
}
