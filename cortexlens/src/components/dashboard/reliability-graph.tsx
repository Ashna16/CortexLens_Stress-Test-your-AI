"use client";

import {
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
  Area,
  ComposedChart,
} from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { StressStage } from "@/lib/types";

interface ReliabilityGraphProps {
  stages: StressStage[];
  failureThreshold: number;
}

export function ReliabilityGraph({ stages, failureThreshold }: ReliabilityGraphProps) {
  const data = stages.map((s) => ({
    tokens: s.label,
    reliability: s.reliabilityScore,
    security: s.securityRuleRetention,
    tools: s.toolAccuracy,
  }));

  return (
    <Card className="col-span-2">
      <CardHeader>
        <CardTitle>Reliability Degradation Curve</CardTitle>
        <p className="text-sm text-zinc-400">Agent reliability vs. context token load</p>
      </CardHeader>
      <CardContent>
        <div className="h-[320px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={data} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id="reliabilityGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#8b5cf6" stopOpacity={0.3} />
                  <stop offset="100%" stopColor="#8b5cf6" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#27272a" />
              <XAxis dataKey="tokens" stroke="#71717a" fontSize={12} />
              <YAxis domain={[0, 100]} stroke="#71717a" fontSize={12} unit="%" />
              <Tooltip
                contentStyle={{
                  backgroundColor: "#18181b",
                  border: "1px solid #3f3f46",
                  borderRadius: "8px",
                  color: "#fafafa",
                }}
              />
              <ReferenceLine
                x={stages.find((s) => s.tokenCount === failureThreshold)?.label}
                stroke="#ef4444"
                strokeDasharray="5 5"
                label={{ value: "Failure", fill: "#ef4444", fontSize: 11 }}
              />
              <Area type="monotone" dataKey="reliability" fill="url(#reliabilityGrad)" stroke="none" />
              <Line type="monotone" dataKey="reliability" stroke="#8b5cf6" strokeWidth={2.5} dot={{ fill: "#8b5cf6", r: 4 }} name="Reliability" />
              <Line type="monotone" dataKey="security" stroke="#f59e0b" strokeWidth={1.5} strokeDasharray="4 4" dot={false} name="Security Rules" />
              <Line type="monotone" dataKey="tools" stroke="#06b6d4" strokeWidth={1.5} strokeDasharray="4 4" dot={false} name="Tool Accuracy" />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  );
}
