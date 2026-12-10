import { NextResponse } from "next/server";
import { syncScheduledPublications } from "@/db";

export async function POST() {
  try {
    const result = await syncScheduledPublications();
    return NextResponse.json(result);
  } catch (err) {
    console.error(
      "POST /api/sync failed:",
      err instanceof Error ? err.message : String(err)
    );
    return NextResponse.json(
      { error: "Failed to synchronize publications" },
      { status: 500 }
    );
  }
}
