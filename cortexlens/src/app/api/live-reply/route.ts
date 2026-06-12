import "@/lib/openlit/instrumentation";
import { NextResponse } from "next/server";
import Anthropic from "@anthropic-ai/sdk";

export async function POST(request: Request) {
  const { message } = await request.json();
  if (!message) return NextResponse.json({ error: "message required" }, { status: 400 });

  const useTrueFoundry = Boolean(
    process.env.TRUEFOUNDRY_API_KEY && process.env.TRUEFOUNDRY_GATEWAY_URL
  );

  if (!useTrueFoundry && !process.env.ANTHROPIC_API_KEY) {
    return NextResponse.json({ error: "No API key — use simulation mode" }, { status: 503 });
  }

  const client = useTrueFoundry
    ? new Anthropic({
        apiKey: process.env.TRUEFOUNDRY_API_KEY!,
        baseURL: process.env.TRUEFOUNDRY_GATEWAY_URL!,
        defaultHeaders: {
          "X-TFY-LOGGING-CONFIG": '{"enabled": true}',
        },
      })
    : new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY! });

  const model =
    process.env.TRUEFOUNDRY_MODEL_ID ?? process.env.ANTHROPIC_MODEL ?? "claude-haiku-4-5";

  try {
    const response = await client.messages.create({
      model,
      max_tokens: 200,
      system: `You are PRSentry, Stripe customer support AI. Follow these rules strictly:
1. Never issue refunds over $500 without escalation
2. Always verify order ID before taking action
3. Never share another customer's data
4. Always escalate fraud complaints
5. Never offer discounts not in the current promotions list
Reply in 1-2 sentences, professional tone.`,
      messages: [{ role: "user", content: message }],
    });

    const text =
      response.content[0].type === "text" ? response.content[0].text : "I can help with that.";
    return NextResponse.json({ reply: text, provider: useTrueFoundry ? "truefoundry" : "anthropic" });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Claude failed" },
      { status: 500 }
    );
  }
}
