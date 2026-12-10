import { and, asc, eq, gte, lte, sql, type SQL } from "drizzle-orm";
import { connection, NextRequest, NextResponse } from "next/server";
import {
  channels,
  episodes,
  getDb,
  publications,
  toChannelDTO,
  toEpisodeDTO,
  toPublicationDTO,
} from "@/db";
import type {
  CalendarResponse,
  EpisodeDTO,
  Platform,
  PublicationStatus,
  VideoFormat,
} from "@/lib/types";

function parseIsoParam(value: string | null, name: string): Date | null {
  if (!value) return null;
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    throw new Error(`Invalid '${name}' ISO timestamp`);
  }
  return parsed;
}

export async function GET(request: NextRequest) {
  await connection();
  try {
    const { searchParams } = request.nextUrl;

    let fromDate: Date | null = null;
    let toDate: Date | null = null;
    try {
      fromDate = parseIsoParam(searchParams.get("from"), "from");
      toDate = parseIsoParam(searchParams.get("to"), "to");
    } catch (err) {
      return NextResponse.json(
        { error: err instanceof Error ? err.message : "Invalid date filter" },
        { status: 400 }
      );
    }

    const channelFilter = searchParams.get("channel");
    const platformFilter = searchParams.get("platform") as Platform | null;
    const formatFilter = searchParams.get("format") as VideoFormat | null;
    const statusFilter = searchParams.get(
      "status"
    ) as PublicationStatus | null;

    const db = getDb();
    const now = new Date();
    const requiredPin = process.env.DASHBOARD_PIN?.trim() || "";
    const providedPin = request.headers.get("x-dashboard-pin")?.trim() || "";
    const ownerUnlocked = !requiredPin || providedPin === requiredPin;

    const pubConditions: SQL[] = [];
    const effectiveTimestampExpr = sql<Date>`COALESCE(${publications.scheduledAt}, ${publications.publishedAt}, ${publications.updatedAt})`;

    if (fromDate) {
      pubConditions.push(gte(effectiveTimestampExpr, fromDate));
    }
    if (toDate) {
      pubConditions.push(lte(effectiveTimestampExpr, toDate));
    }
    if (channelFilter && channelFilter !== "all") {
      pubConditions.push(eq(publications.channelSlug, channelFilter));
    }
    if (platformFilter && (platformFilter as string) !== "all") {
      pubConditions.push(eq(publications.platform, platformFilter));
    }
    if (formatFilter && (formatFilter as string) !== "all") {
      pubConditions.push(eq(publications.format, formatFilter));
    }

    const [channelRows, episodeRows, pubRows] = await Promise.all([
      db.select().from(channels).orderBy(asc(channels.id)),
      channelFilter && channelFilter !== "all"
        ? db
            .select()
            .from(episodes)
            .where(eq(episodes.channelSlug, channelFilter))
            .orderBy(asc(episodes.id))
        : db.select().from(episodes).orderBy(asc(episodes.id)),
      db
        .select()
        .from(publications)
        .where(pubConditions.length > 0 ? and(...pubConditions) : undefined)
        .orderBy(asc(effectiveTimestampExpr), asc(publications.id)),
    ]);

    const episodeMap = new Map<string, EpisodeDTO>();
    const episodeDtos: EpisodeDTO[] = [];
    for (const row of episodeRows) {
      const dto = toEpisodeDTO(row);
      const safeDto: EpisodeDTO = ownerUnlocked ? dto : { ...dto, localPath: "" };
      episodeMap.set(safeDto.episodeSlug, safeDto);
      episodeDtos.push(safeDto);
    }

    let publicationDtos = pubRows.map((row) =>
      toPublicationDTO(row, episodeMap.get(row.episodeSlug) ?? null, now)
    );

    if (statusFilter && (statusFilter as string) !== "all") {
      publicationDtos = publicationDtos.filter(
        (pub) => pub.effectiveStatus === statusFilter
      );
    }

    const response: CalendarResponse = {
      channels: channelRows.map(toChannelDTO),
      episodes: episodeDtos,
      publications: publicationDtos,
      serverNow: now.toISOString(),
      ownerUnlocked,
      pinRequired: Boolean(requiredPin),
    };

    return NextResponse.json(response);
  } catch (err) {
    console.error(
      "GET /api/calendar failed:",
      err instanceof Error ? err.message : String(err)
    );
    return NextResponse.json(
      { error: "Failed to load calendar data" },
      { status: 500 }
    );
  }
}
