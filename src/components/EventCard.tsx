"use client";

import type { ChannelDTO, PublicationDTO } from "@/lib/types";
import {
  getStatusBadgeInfo,
  PLATFORM_META,
  PlatformIcon,
} from "@/components/calendar-meta";
import { formatLimaTime } from "@/components/RealTimeClock";
import { cn } from "@/lib/utils";
import { Check } from "lucide-react";

export interface EventCardProps {
  publication: PublicationDTO;
  channel?: ChannelDTO;
  compact?: boolean;
  markingId?: number | null;
  onSelect: (pub: PublicationDTO) => void;
  onQuickPublish?: (pub: PublicationDTO) => void;
}

export function EventCard({
  publication,
  channel,
  compact = false,
  markingId,
  onSelect,
  onQuickPublish,
}: EventCardProps) {
  const platformMeta = PLATFORM_META[publication.platform];
  const statusInfo = getStatusBadgeInfo(
    publication.effectiveStatus,
    publication.autoTransitioned
  );
  const timeIso = publication.scheduledAt ?? publication.publishedAt;
  const timeLabel = timeIso ? formatLimaTime(timeIso) : "Sin hora";
  const channelColor = channel?.colorHex ?? "#0F766E";
  const channelName = channel?.name ?? publication.channelSlug;
  const isInboxDraft = publication.effectiveStatus === "INBOX_DRAFT";
  const isMarking = markingId === publication.id;

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={() => onSelect(publication)}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onSelect(publication);
        }
      }}
      style={{ borderLeftColor: channelColor }}
      className={cn(
        "group relative flex w-full cursor-pointer flex-col gap-1.5 rounded-lg border border-border border-l-[3px] bg-card text-left transition-all duration-150 ease-out hover:border-foreground/25 hover:shadow-sm focus-visible:outline-2 focus-visible:outline-ring",
        compact ? "p-2" : "p-2.5"
      )}
    >
      {/* Fila superior: Plataforma + Hora + Formato */}
      <div className="flex items-center justify-between gap-1.5">
        <div className="flex min-w-0 items-center gap-1.5">
          <span
            className={cn(
              "inline-flex shrink-0 items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-semibold",
              platformMeta.pillClass
            )}
          >
            <PlatformIcon platform={publication.platform} className="size-2.5" />
            <span>{platformMeta.short}</span>
          </span>
          <span className="truncate font-mono text-[11px] font-semibold text-foreground tabular-nums">
            {timeLabel}
          </span>
        </div>

        <span className="shrink-0 rounded border border-border bg-secondary px-1 py-0.5 font-mono text-[10px] font-medium text-muted-foreground tabular-nums">
          {publication.format}
        </span>
      </div>

      {/* Título legible */}
      <p
        className={cn(
          "text-xs font-medium leading-snug text-foreground break-words",
          compact ? "line-clamp-2" : "line-clamp-3"
        )}
        title={publication.title}
      >
        {publication.title}
      </p>

      {/* Pie: Canal + Estado / Botón rápido */}
      <div className="mt-auto flex flex-wrap items-center justify-between gap-1.5 pt-0.5">
        <div className="flex min-w-0 items-center gap-1.5">
          <span
            className="size-2 shrink-0 rounded-full"
            style={{ backgroundColor: channelColor }}
          />
          <span className="truncate text-[10px] font-medium text-muted-foreground">
            {channelName}
          </span>
        </div>

        <div className="flex items-center gap-1">
          <span
            className={cn(
              "inline-flex items-center gap-1 rounded-full border px-1.5 py-0.5 text-[10px] font-medium whitespace-nowrap",
              statusInfo.badgeClass
            )}
          >
            <span className={cn("size-1.5 rounded-full", statusInfo.dotClass)} />
            <span>{statusInfo.label}</span>
          </span>
        </div>
      </div>

      {/* Botón rápido 1 clic para Inbox TikTok */}
      {isInboxDraft && onQuickPublish && (
        <button
          type="button"
          disabled={isMarking}
          onClick={(e) => {
            e.stopPropagation();
            onQuickPublish(publication);
          }}
          className="mt-0.5 inline-flex min-h-[34px] w-full items-center justify-center gap-1 rounded-md border border-teal-300/80 bg-teal-50/90 px-2 text-[11px] font-semibold text-teal-800 transition-colors duration-150 ease-out hover:bg-teal-100 disabled:opacity-50 dark:border-teal-500/35 dark:bg-teal-500/15 dark:text-teal-200 dark:hover:bg-teal-500/25 md:min-h-[28px]"
        >
          <Check className="size-3" />
          <span>{isMarking ? "Marcando…" : "✓ Publicado"}</span>
        </button>
      )}
    </div>
  );
}
