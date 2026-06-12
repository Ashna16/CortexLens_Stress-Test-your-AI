const COMPOSIO_BASE = "https://backend.composio.dev/api/v3.1";

export async function executeComposioTool<T = unknown>(
  toolSlug: string,
  args: {
    userId?: string;
    connectedAccountId?: string;
    arguments: Record<string, unknown>;
  }
): Promise<{ successful: boolean; data?: T; error?: string }> {
  const apiKey = process.env.COMPOSIO_API_KEY;
  if (!apiKey) return { successful: false, error: "COMPOSIO_API_KEY not set" };

  const res = await fetch(`${COMPOSIO_BASE}/tools/execute/${toolSlug}`, {
    method: "POST",
    headers: {
      "x-api-key": apiKey,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      user_id: args.userId ?? process.env.COMPOSIO_USER_ID ?? "cortexlens-default",
      connected_account_id: args.connectedAccountId,
      arguments: args.arguments,
    }),
  });

  const payload = (await res.json()) as {
    successful?: boolean;
    data?: T;
    error?: string;
  };

  return {
    successful: Boolean(payload.successful),
    data: payload.data,
    error: payload.error,
  };
}

export async function getActiveConnectedAccountId(toolkitSlug: string): Promise<string | null> {
  const apiKey = process.env.COMPOSIO_API_KEY;
  if (!apiKey) return null;

  const res = await fetch(
    `https://backend.composio.dev/api/v3/connected_accounts?toolkit_slugs=${toolkitSlug}&statuses=ACTIVE`,
    { headers: { "x-api-key": apiKey } }
  );
  if (!res.ok) return null;

  const data = (await res.json()) as { items?: { id: string }[] };
  return data.items?.[0]?.id ?? null;
}
