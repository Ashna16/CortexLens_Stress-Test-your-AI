"use client";

import { ExternalLink } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { IntegrationEvent } from "@/lib/types";

const statusVariant = {
  live: "success",
  mock: "warning",
  simulated: "secondary",
  failed: "error",
  skipped: "secondary",
} as const;

const sponsorColors: Record<string, string> = {
  TrueFoundry: "text-orange-300",
  Composio: "text-violet-300",
  GitHub: "text-zinc-200",
  ClickHouse: "text-yellow-300",
  Anthropic: "text-amber-300",
  "PR-Sentry": "text-emerald-300",
};

export function IntegrationTrailPanel({ events }: { events: IntegrationEvent[] }) {
  return (
    <Card className="border-zinc-800 bg-zinc-900/60">
      <CardHeader className="pb-3">
        <CardTitle className="text-base text-zinc-100">Sponsor Integration Trail</CardTitle>
        <p className="text-xs text-zinc-500">
          Live vs simulated — what actually ran during this test
        </p>
      </CardHeader>
      <CardContent className="space-y-3">
        {events.map((event, i) => (
          <div
            key={`${event.sponsor}-${event.action}-${i}`}
            className="rounded-lg border border-zinc-800 bg-zinc-950/50 px-3 py-2.5"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className={`text-sm font-medium ${sponsorColors[event.sponsor] ?? "text-zinc-200"}`}>
                  {event.sponsor}
                </span>
                <Badge variant={statusVariant[event.status]}>{event.status}</Badge>
              </div>
              <span className="text-[10px] text-zinc-600">
                {new Date(event.timestamp).toLocaleTimeString()}
              </span>
            </div>
            <p className="mt-1 text-sm text-zinc-300">{event.action}</p>
            <p className="mt-0.5 text-xs text-zinc-500">{event.detail}</p>
            {event.proof && event.proof.startsWith("http") && (
              <a
                href={event.proof}
                target="_blank"
                rel="noreferrer"
                className="mt-1 inline-flex items-center gap-1 text-xs text-violet-400 hover:text-violet-300"
              >
                View proof <ExternalLink className="h-3 w-3" />
              </a>
            )}
          </div>
        ))}
      </CardContent>
    </Card>
  );
}
