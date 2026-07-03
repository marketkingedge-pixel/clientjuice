import { NextResponse } from "next/server";

export async function GET() {
  return NextResponse.json({
    status: "ok",
    anthropicConfigured: Boolean(process.env.ANTHROPIC_API_KEY),
    hubspotConfigured: Boolean(process.env.HUBSPOT_ACCESS_TOKEN),
  });
}
