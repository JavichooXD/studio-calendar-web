import { neon } from "@neondatabase/serverless";
import { and, eq, isNotNull, lte } from "drizzle-orm";
import { drizzle, type NeonHttpDatabase } from "drizzle-orm/neon-http";
import type {
  ChannelDTO,
  EpisodeDTO,
  Platform,
  PublicationDTO,
  QuotaSnapshotDTO,
} from "../lib/types";
import * as schema from "./schema";
import {
  channels,
  episodes,
  publications,
  type ChannelRow,
  type EpisodeRow,
  type PublicationRow,
  type QuotaSnapshotRow,
} from "./schema";

let cachedDb: NeonHttpDatabase<typeof schema> | null = null;

/**
 * Returns a lazily initialized Drizzle client backed by Neon HTTP.
 * Avoids reading DATABASE_URL at module load time so `next build` succeeds without DB env vars.
 */
export function getDb(): NeonHttpDatabase<typeof schema> {
  if (cachedDb) {
    return cachedDb;
  }

  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    throw new Error("DATABASE_URL environment variable is not set");
  }

  const sql = neon(databaseUrl);
  cachedDb = drizzle(sql, { schema });
  return cachedDb;
}

export function getLimaDateKey(date: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Lima",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

export function toChannelDTO(row: ChannelRow): ChannelDTO {
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    studioCode: row.studioCode,
    colorHex: row.colorHex,
    platforms: row.platforms,
    createdAt: row.createdAt.toISOString(),
  };
}

export function toEpisodeDTO(row: EpisodeRow): EpisodeDTO {
  return {
    id: row.id,
    channelSlug: row.channelSlug,
    episodeSlug: row.episodeSlug,
    title: row.title,
    format: row.format,
    voiceEngine: row.voiceEngine,
    localPath: row.localPath,
    stage: row.stage,
    notes: row.notes,
    updatedAt: row.updatedAt.toISOString(),
  };
}

export function toPublicationDTO(
  row: PublicationRow,
  episode: EpisodeDTO | null = null,
  now: Date = new Date()
): PublicationDTO {
  const autoTransitioned =
    row.platform !== "tiktok" &&
    row.status === "SCHEDULED" &&
    row.scheduledAt !== null &&
    row.scheduledAt.getTime() <= now.getTime();

  return {
    id: row.id,
    episodeSlug: row.episodeSlug,
    channelSlug: row.channelSlug,
    platform: row.platform,
    format: row.format,
    title: row.title,
    caption: row.caption,
    status: row.status,
    effectiveStatus: autoTransitioned ? "PUBLISHED" : row.status,
    autoTransitioned,
    scheduledAt: row.scheduledAt ? row.scheduledAt.toISOString() : null,
    publishedAt: row.publishedAt ? row.publishedAt.toISOString() : null,
    verifiedAt: row.verifiedAt ? row.verifiedAt.toISOString() : null,
    externalId: row.externalId,
    permalink: row.permalink,
    thumbnailUrl: row.thumbnailUrl,
    errorMessage: row.errorMessage,
    updatedAt: row.updatedAt.toISOString(),
    episode,
  };
}

export function toQuotaSnapshotDTO(row: QuotaSnapshotRow): QuotaSnapshotDTO {
  return {
    id: row.id,
    dateKey: row.dateKey,
    youtubeUsedUnits: row.youtubeUsedUnits,
    youtubeDailyLimit: row.youtubeDailyLimit,
    geminiTtsCalls: row.geminiTtsCalls,
    geminiTtsChars: row.geminiTtsChars,
    updatedAt: row.updatedAt.toISOString(),
  };
}

const DEFAULT_PLATFORMS: Platform[] = [
  "youtube",
  "facebook",
  "instagram",
  "tiktok",
];

function formatSlugLabel(slug: string): string {
  return slug
    .split(/[_-]+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

/**
 * Ensures a channel row exists for an incoming webhook event so unknown channels store cleanly.
 */
export async function ensureChannelExists(
  db: NeonHttpDatabase<typeof schema>,
  channelSlug: string
): Promise<void> {
  await db
    .insert(channels)
    .values({
      slug: channelSlug,
      name: formatSlugLabel(channelSlug) || channelSlug,
      studioCode: channelSlug,
      colorHex: "#A855F7",
      platforms: DEFAULT_PLATFORMS,
    })
    .onConflictDoNothing({ target: channels.slug });
}

/**
 * Ensures an episode row exists for an incoming publication webhook event.
 */
export async function ensureEpisodeExists(
  db: NeonHttpDatabase<typeof schema>,
  data: {
    channelSlug: string;
    episodeSlug: string;
    title: string;
    format: "9:16" | "16:9";
  }
): Promise<void> {
  await db
    .insert(episodes)
    .values({
      channelSlug: data.channelSlug,
      episodeSlug: data.episodeSlug,
      title: data.title,
      format: data.format,
      stage: "PUBLISHING",
    })
    .onConflictDoNothing({ target: episodes.episodeSlug });
}

interface YouTubeVideoItem {
  id: string;
  status?: {
    uploadStatus?: string;
    privacyStatus?: string;
    rejectionReason?: string;
  };
}

export interface SyncResult {
  syncedCount: number;
  checkedYouTube: number;
  updatedIds: number[];
}

/**
 * Transitions overdue SCHEDULED publications, verifying YouTube items via Data API v3 when YOUTUBE_API_KEY is set.
 */
export async function syncScheduledPublications(): Promise<SyncResult> {
  const db = getDb();
  const now = new Date();

  const overdue = await db
    .select()
    .from(publications)
    .where(
      and(
        eq(publications.status, "SCHEDULED"),
        isNotNull(publications.scheduledAt),
        lte(publications.scheduledAt, now)
      )
    );

  if (overdue.length === 0) {
    return { syncedCount: 0, checkedYouTube: 0, updatedIds: [] };
  }

  const youtubeApiKey = process.env.YOUTUBE_API_KEY?.trim() || "";
  const ytToCheck = youtubeApiKey
    ? overdue.filter((p) => p.platform === "youtube" && Boolean(p.externalId))
    : [];
  const autoTransitionList = youtubeApiKey
    ? overdue.filter((p) => !(p.platform === "youtube" && Boolean(p.externalId)))
    : overdue;

  const updatedIds: number[] = [];
  let checkedYouTube = 0;

  for (let i = 0; i < ytToCheck.length; i += 50) {
    const batch = ytToCheck.slice(i, i + 50);
    const ids = batch
      .map((p) => p.externalId)
      .filter((id): id is string => Boolean(id));

    if (ids.length === 0) continue;

    const url = new URL("https://www.googleapis.com/youtube/v3/videos");
    url.searchParams.set("part", "status,statistics");
    url.searchParams.set("id", ids.join(","));
    url.searchParams.set("key", youtubeApiKey);

    try {
      const res = await fetch(url.toString(), { cache: "no-store" });
      if (!res.ok) {
        console.warn(
          `YouTube videos.list returned HTTP ${res.status}; skipping batch.`
        );
        continue;
      }

      const data = (await res.json()) as { items?: YouTubeVideoItem[] };
      const byId = new Map<string, YouTubeVideoItem>();
      for (const item of data.items ?? []) {
        byId.set(item.id, item);
      }

      checkedYouTube += batch.length;

      for (const pub of batch) {
        const ytItem = pub.externalId ? byId.get(pub.externalId) : undefined;
        const uploadStatus = ytItem?.status?.uploadStatus;
        const privacyStatus = ytItem?.status?.privacyStatus;

        if (
          !ytItem ||
          uploadStatus === "rejected" ||
          uploadStatus === "deleted" ||
          uploadStatus === "failed"
        ) {
          const errorMessage = !ytItem
            ? "Video not found on YouTube (deleted or still unavailable)"
            : ytItem.status?.rejectionReason ||
              `YouTube uploadStatus: ${uploadStatus}`;

          await db
            .update(publications)
            .set({
              status: "FAILED",
              errorMessage,
              updatedAt: now,
            })
            .where(eq(publications.id, pub.id));
          updatedIds.push(pub.id);
        } else if (privacyStatus === "public") {
          await db
            .update(publications)
            .set({
              status: "PUBLISHED",
              verifiedAt: now,
              publishedAt: pub.scheduledAt ?? now,
              errorMessage: null,
              updatedAt: now,
            })
            .where(eq(publications.id, pub.id));
          updatedIds.push(pub.id);
        }
      }
    } catch (err) {
      console.warn(
        "Failed to query YouTube Data API during sync:",
        err instanceof Error ? err.message : String(err)
      );
    }
  }

  for (const pub of autoTransitionList) {
    await db
      .update(publications)
      .set({
        status: "PUBLISHED",
        publishedAt: pub.scheduledAt ?? now,
        updatedAt: now,
      })
      .where(eq(publications.id, pub.id));
    updatedIds.push(pub.id);
  }

  return {
    syncedCount: updatedIds.length,
    checkedYouTube,
    updatedIds,
  };
}

export * from "./schema";
