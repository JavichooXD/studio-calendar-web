import { desc } from "drizzle-orm";
import { connection, NextResponse } from "next/server";
import {
  getDb,
  getLimaDateKey,
  quotaSnapshots,
  toQuotaSnapshotDTO,
} from "@/db";
import type { QuotaSnapshotDTO, QuotasResponse } from "@/lib/types";

export async function GET() {
  await connection();
  try {
    const db = getDb();
    const now = new Date();
    const todayKey = getLimaDateKey(now);

    const rows = await db
      .select()
      .from(quotaSnapshots)
      .orderBy(desc(quotaSnapshots.dateKey))
      .limit(14);

    const history = rows.map(toQuotaSnapshotDTO);
    const today: QuotaSnapshotDTO = history.find(
      (item) => item.dateKey === todayKey
    ) ?? {
      dateKey: todayKey,
      youtubeUsedUnits: 0,
      youtubeDailyLimit: 10000,
      geminiTtsCalls: 0,
      geminiTtsChars: 0,
      updatedAt: now.toISOString(),
    };

    const response: QuotasResponse = {
      today,
      history,
    };

    return NextResponse.json(response);
  } catch (err) {
    console.error(
      "GET /api/quotas failed:",
      err instanceof Error ? err.message : String(err)
    );
    return NextResponse.json(
      { error: "Failed to load quota snapshots" },
      { status: 500 }
    );
  }
}
