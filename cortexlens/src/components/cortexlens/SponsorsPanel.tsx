"use client";

import { Card, CardContent } from "@/components/ui/card";

const SPONSORS = [
  {
    name: "Anthropic",
    role: "Claude API",
    use: "Live Mode — real Claude for first 3 support messages",
  },
  {
    name: "Composio",
    role: "Slack & GitHub",
    use: "Routes failure alerts to Slack via connected account",
  },
  {
    name: "TrueFoundry",
    role: "AI Gateway",
    use: "Traces token usage in Live Mode through the gateway",
  },
  {
    name: "ClickHouse",
    role: "Metrics store",
    use: "Persists every stress test run and failure history",
  },
];

export function SponsorsPanel() {
  return (
    <div>
      <p className="mb-2 text-xs font-medium uppercase tracking-wider text-zinc-500">
        Integrations
      </p>
      <div className="grid grid-cols-2 gap-2">
        {SPONSORS.map((s) => (
          <Card key={s.name} className="border-zinc-800/80 bg-zinc-950/50 py-0">
            <CardContent className="p-2.5">
              <p className="text-[11px] font-semibold text-zinc-200">{s.name}</p>
              <p className="text-[9px] text-[#3B82F6]">{s.role}</p>
              <p className="mt-1 text-[9px] leading-snug text-zinc-500">{s.use}</p>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
