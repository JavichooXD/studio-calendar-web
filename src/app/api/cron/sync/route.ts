import { connection, NextRequest, NextResponse } from "next/server";
import { syncScheduledPublications } from "@/db";

export async function GET(request: NextRequest) {
  await connection();
  const cronSecret = process.env.CRON_SECRET;
  const authHeader = request.headers.get("authorization");

  if (!cronSecret || authHeader !== `Bearer ${cronSecret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const result = await syncScheduledPublications();
    return NextResponse.json(result);
  } catch (err) {
    console.error(
      "GET /api/cron/sync failed:",
      err instanceof Error ? err.message : String(err)
    );
    return NextResponse.json(
      { error: "Failed to run scheduled sync" },
      { status: 500 }
    );
  }
}
