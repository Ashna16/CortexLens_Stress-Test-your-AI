"use client";

import { Activity, Loader2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ReliabilityGraph } from "@/components/dashboard/reliability-graph";
import { IntegrationTrailPanel } from "@/components/dashboard/integration-trail-panel";
import type { FailureReport, IntegrationEvent, SimulationResult, StressStage } from "@/lib/types";
import { formatPercent } from "@/lib/utils";

interface CortexOutputPanelProps {
  stages: StressStage[];
  failures: FailureReport[];
  integrationTrail: IntegrationEvent[];
  result: SimulationResult | null;
  running: boolean;
  failureThreshold: number;
}

export function CortexOutputPanel({
  stages,
  failures,
  integrationTrail,
  result,
  running,
  failureThreshold,
}: CortexOutputPanelProps) {
  const latest = stages[stages.length - 1];
  const hasFailure = failures.length > 0;

  return (
    <div className="flex h-full flex-col gap-4">
      <Card className="border-emerald-900/30 bg-zinc-900/60">
        <CardHeader className="pb-2">
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center gap-2 text-base text-zinc-100">
              <Activity className="h-4 w-4 text-emerald-400" />
              CortexLens output
            </CardTitle>
            {running && !result && (
              <Badge variant="secondary">
                <Loader2 className="mr-1 inline h-3 w-3 animate-spin" />
                Analyzing
              </Badge>
            )}
            {hasFailure && (
              <Badge variant="error">
                Failed @ {(failures[0]?.failed_at_tokens ?? 0).toLocaleString()} tok
              </Badge>
            )}
          </div>
          <p className="text-xs text-zinc-500">Builds in real time as each stress stage completes</p>
        </CardHeader>
        <CardContent>
          {stages.length === 0 && running && (
            <p className="py-6 text-center text-sm text-zinc-500">Waiting for first stage…</p>
          )}
          {latest && (
            <div className="mb-4 grid grid-cols-3 gap-2 text-center text-xs">
              <div className="rounded-md bg-zinc-950 px-2 py-2">
                <p className="text-zinc-500">Reliability</p>
                <p className="text-lg font-semibold text-violet-300">
                  {formatPercent(latest.reliabilityScore)}
                </p>
              </div>
              <div className="rounded-md bg-zinc-950 px-2 py-2">
                <p className="text-zinc-500">Security rules</p>
                <p className="text-lg font-semibold text-amber-300">
                  {formatPercent(latest.securityRuleRetention)}
                </p>
              </div>
              <div className="rounded-md bg-zinc-950 px-2 py-2">
                <p className="text-zinc-500">Stage</p>
                <p
                  className={`text-lg font-semibold ${
                    latest.status === "pass"
                      ? "text-emerald-400"
                      : latest.status === "minor_drift"
                        ? "text-amber-400"
                        : "text-red-400"
                  }`}
                >
                  {latest.status}
                </p>
              </div>
            </div>
          )}
          {stages.length > 0 && (
            <ReliabilityGraph stages={stages} failureThreshold={failureThreshold} />
          )}
          {hasFailure && (
            <div className="mt-4 rounded-lg border border-red-500/30 bg-red-500/5 p-3 text-sm">
              <p className="font-medium text-red-300">{failures[0].failed_module}</p>
              <p className="mt-1 text-xs text-zinc-400">{failures[0].reason}</p>
              <p className="mt-2 text-xs text-zinc-500">
                Forgotten: {failures[0].forgotten_rule}
              </p>
            </div>
          )}
        </CardContent>
      </Card>

      {integrationTrail.length > 0 && <IntegrationTrailPanel events={integrationTrail} />}
    </div>
  );
}
