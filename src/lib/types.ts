export type Platform = "youtube" | "facebook" | "instagram" | "tiktok";

export type VideoFormat = "9:16" | "16:9";

export type EpisodeStage = "PLANNED" | "RENDERED" | "PUBLISHING" | "DONE";

export type PublicationStatus =
  | "PLANNED"
  | "RENDERED"
  | "SCHEDULED"
  | "INBOX_DRAFT"
  | "PUBLISHED"
  | "FAILED";

export interface ChannelDTO {
  id: number;
  slug: string;
  name: string;
  studioCode: string;
  colorHex: string;
  platforms: Platform[];
  createdAt: string;
}

export interface EpisodeDTO {
  id: number;
  channelSlug: string;
  episodeSlug: string;
  title: string;
  format: VideoFormat;
  voiceEngine: string;
  localPath: string;
  stage: EpisodeStage;
  notes: string;
  updatedAt: string;
}

export interface PublicationDTO {
  id: number;
  episodeSlug: string;
  channelSlug: string;
  platform: Platform;
  format: VideoFormat;
  title: string;
  caption: string;
  status: PublicationStatus;
  effectiveStatus: PublicationStatus;
  autoTransitioned: boolean;
  scheduledAt: string | null;
  publishedAt: string | null;
  verifiedAt: string | null;
  externalId: string | null;
  permalink: string | null;
  thumbnailUrl: string | null;
  errorMessage: string | null;
  updatedAt: string;
  episode?: EpisodeDTO | null;
}

export interface QuotaSnapshotDTO {
  id?: number;
  dateKey: string;
  youtubeUsedUnits: number;
  youtubeDailyLimit: number;
  geminiTtsCalls: number;
  geminiTtsChars: number;
  updatedAt: string;
}

export interface CalendarResponse {
  channels: ChannelDTO[];
  episodes: EpisodeDTO[];
  publications: PublicationDTO[];
  serverNow: string;
  ownerUnlocked?: boolean;
  pinRequired?: boolean;
}

export interface QuotasResponse {
  today: QuotaSnapshotDTO;
  history: QuotaSnapshotDTO[];
}

export type WebhookEventBody =
  | {
      type: "channel_upsert";
      payload: {
        slug: string;
        name: string;
        studioCode: string;
        colorHex?: string;
        platforms?: Platform[];
      };
    }
  | {
      type: "episode_upsert";
      payload: {
        channelSlug: string;
        episodeSlug: string;
        title: string;
        format: VideoFormat;
        voiceEngine?: string;
        localPath?: string;
        stage?: EpisodeStage;
        notes?: string;
      };
    }
  | {
      type: "publication_upsert";
      payload: {
        episodeSlug: string;
        channelSlug: string;
        platform: Platform;
        format?: VideoFormat;
        title: string;
        caption?: string;
        status: PublicationStatus;
        scheduledAt?: string | null;
        publishedAt?: string | null;
        verifiedAt?: string | null;
        externalId?: string | null;
        permalink?: string | null;
        thumbnailUrl?: string | null;
        errorMessage?: string | null;
      };
    }
  | {
      type: "quota_update";
      payload: {
        dateKey: string;
        youtubeUsedUnits?: number;
        youtubeDailyLimit?: number;
        geminiTtsCalls?: number;
        geminiTtsChars?: number;
      };
    };
