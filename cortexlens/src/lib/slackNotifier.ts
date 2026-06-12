export interface SlackFailurePayload {
  type: "failure" | "summary";
  tokenCount?: number;
  failedRule?: string;
  failedModule?: string;
  severity?: string;
  whatHappened?: string;
  customerMessage?: string;
  agentResponse?: string;
  suggestedFix?: string;
  finalReliability?: number;
  totalFailures?: number;
  firstFailureAt?: number;
  criticalFailureAt?: number;
  mostVulnerableModule?: string;
}

export async function sendSlackNotification(payload: SlackFailurePayload): Promise<boolean> {
  try {
    const res = await fetch("/api/slack", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    return res.ok;
  } catch {
    return false;
  }
}
