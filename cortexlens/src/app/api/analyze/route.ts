import { NextResponse } from "next/server";
import { analyzePRSentryCodebase } from "@/lib/parser/dependency-parser";

export async function GET() {
  const analysis = analyzePRSentryCodebase("acme/pr-sentry");
  return NextResponse.json(analysis);
}
