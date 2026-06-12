"use client";

import { useEffect, useState } from "react";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ReferenceDot,
} from "recharts";
import type { GraphPoint } from "@/lib/simulationEngine";

export function ReliabilityGraph({ points }: { points: GraphPoint[] }) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const data = points.map((p) => ({
    tokens: p.tokens,
    reliability: p.reliability,
    fail: p.isFailure,
  }));

  if (!mounted) {
    return (
      <div>
        <p className="mb-2 text-xs font-medium uppercase tracking-wider text-zinc-500">
          Reliability Graph
        </p>
        <div className="flex h-44 items-center justify-center rounded-lg border border-zinc-800 bg-zinc-950/50 text-xs text-zinc-600">
          Loading chart…
        </div>
      </div>
    );
  }

  if (data.length < 2) {
    return (
      <div>
        <p className="mb-2 text-xs font-medium uppercase tracking-wider text-zinc-500">
          Reliability Graph
        </p>
        <div className="flex h-44 items-center justify-center rounded-lg border border-dashed border-zinc-800 text-xs text-zinc-600">
          Run stress test to plot reliability
        </div>
      </div>
    );
  }

  return (
    <div>
      <p className="mb-2 text-xs font-medium uppercase tracking-wider text-zinc-500">
        Reliability Graph
      </p>
      <div className="h-44 w-full min-w-0">
        <ResponsiveContainer width="100%" height={176} minWidth={0}>
          <LineChart data={data} margin={{ top: 4, right: 8, left: -20, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#27272a" />
            <XAxis
              dataKey="tokens"
              tick={{ fill: "#71717a", fontSize: 10 }}
              tickFormatter={(v) => `${(Number(v) / 1000).toFixed(0)}k`}
            />
            <YAxis domain={[0, 100]} tick={{ fill: "#71717a", fontSize: 10 }} />
            <Tooltip
              contentStyle={{
                background: "#18181b",
                border: "1px solid #3f3f46",
                borderRadius: 8,
                fontSize: 11,
              }}
              formatter={(value) => [`${value}%`, "Reliability"]}
              labelFormatter={(l) => `${Number(l).toLocaleString()} tokens`}
            />
            <Line
              type="monotone"
              dataKey="reliability"
              stroke="#3B82F6"
              strokeWidth={2}
              dot={false}
              isAnimationActive={false}
            />
            {data
              .filter((d) => d.fail)
              .map((d, i) => (
                <ReferenceDot
                  key={`${d.tokens}-${i}`}
                  x={d.tokens}
                  y={d.reliability}
                  r={5}
                  fill="#EF4444"
                  stroke="#fff"
                  strokeWidth={1}
                />
              ))}
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
