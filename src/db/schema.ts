import { isNotNull } from "drizzle-orm";
import {
  index,
  integer,
  jsonb,
  pgTable,
  serial,
  text,
  timestamp,
  uniqueIndex,
} from "drizzle-orm/pg-core";
import type {
  EpisodeStage,
  Platform,
  PublicationStatus,
  VideoFormat,
} from "../lib/types";

export const channels = pgTable("channels", {
  id: serial("id").primaryKey(),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
  studioCode: text("studio_code").notNull(),
  colorHex: text("color_hex").notNull().default("#38BDF8"),
  platforms: jsonb("platforms")
    .$type<Platform[]>()
    .notNull()
    .default(["youtube", "facebook", "instagram", "tiktok"]),
  createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
});

export const episodes = pgTable(
  "episodes",
  {
    id: serial("id").primaryKey(),
    channelSlug: text("channel_slug").notNull(),
    episodeSlug: text("episode_slug").notNull().unique(),
    title: text("title").notNull(),
    format: text("format").$type<VideoFormat>().notNull().default("9:16"),
    voiceEngine: text("voice_engine").notNull().default(""),
    localPath: text("local_path").notNull().default(""),
    stage: text("stage").$type<EpisodeStage>().notNull().default("PLANNED"),
    notes: text("notes").notNull().default(""),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [index("episodes_channel_slug_idx").on(table.channelSlug)]
);

export const publications = pgTable(
  "publications",
  {
    id: serial("id").primaryKey(),
    episodeSlug: text("episode_slug").notNull(),
    channelSlug: text("channel_slug").notNull(),
    platform: text("platform").$type<Platform>().notNull(),
    format: text("format").$type<VideoFormat>().notNull().default("9:16"),
    title: text("title").notNull(),
    caption: text("caption").notNull().default(""),
    status: text("status")
      .$type<PublicationStatus>()
      .notNull()
      .default("PLANNED"),
    scheduledAt: timestamp("scheduled_at", { withTimezone: true }),
    publishedAt: timestamp("published_at", { withTimezone: true }),
    verifiedAt: timestamp("verified_at", { withTimezone: true }),
    externalId: text("external_id"),
    permalink: text("permalink"),
    thumbnailUrl: text("thumbnail_url"),
    errorMessage: text("error_message"),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    uniqueIndex("publications_episode_platform_uidx").on(
      table.episodeSlug,
      table.platform
    ),
    uniqueIndex("publications_channel_platform_external_uidx")
      .on(table.channelSlug, table.platform, table.externalId)
      .where(isNotNull(table.externalId)),
    index("publications_channel_slug_idx").on(table.channelSlug),
    index("publications_scheduled_at_idx").on(table.scheduledAt),
  ]
);

export const quotaSnapshots = pgTable("quota_snapshots", {
  id: serial("id").primaryKey(),
  dateKey: text("date_key").notNull().unique(),
  youtubeUsedUnits: integer("youtube_used_units").notNull().default(0),
  youtubeDailyLimit: integer("youtube_daily_limit").notNull().default(10000),
  geminiTtsCalls: integer("gemini_tts_calls").notNull().default(0),
  geminiTtsChars: integer("gemini_tts_chars").notNull().default(0),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
});

export type ChannelRow = typeof channels.$inferSelect;
export type EpisodeRow = typeof episodes.$inferSelect;
export type PublicationRow = typeof publications.$inferSelect;
export type QuotaSnapshotRow = typeof quotaSnapshots.$inferSelect;
