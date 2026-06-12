import { NextResponse } from "next/server";
import { metricsStore } from "@/lib/clickhouse/store";

export async function GET() {
  const results = await metricsStore.getAll();
  return NextResponse.json(results);
}
