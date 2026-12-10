"use client";

import { useMemo } from "react";
import type { ChannelDTO, PublicationDTO } from "@/lib/types";
import {
  getStatusBadgeInfo,
  PLATFORM_META,
  PlatformIcon,
} from "@/components/calendar-meta";
import {
  formatLimaFullDayLabel,
  formatLimaTime,
  getLimaDateKey,
  getLimaParts,
} from "@/components/RealTimeClock";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { CalendarX2, Check, ExternalLink } from "lucide-react";

export interface ListViewProps {
  publications: PublicationDTO[];
  channelMap: Map<string, ChannelDTO>;
  nowMs: number;
  markingId: number | null;
  onSelectPublication: (pub: PublicationDTO) => void;
  onQuickPublish: (pub: PublicationDTO) => void;
}

export function ListView({
  publications,
  channelMap,
  nowMs,
  markingId,
  onSelectPublication,
  onQuickPublish,
}: ListViewProps) {
  const todayKey = useMemo(() => getLimaDateKey(new Date(nowMs)), [nowMs]);

  const groups = useMemo(() => {
    const sorted = [...publications].sort((a, b) => {
      const ta = new Date(
        a.scheduledAt ?? a.publishedAt ?? a.updatedAt
      ).getTime();
      const tb = new Date(
        b.scheduledAt ?? b.publishedAt ?? b.updatedAt
      ).getTime();
      return tb - ta || a.id - b.id;
    });

    const map = new Map<string, PublicationDTO[]>();
    for (const pub of sorted) {
      const iso = pub.scheduledAt ?? pub.publishedAt ?? pub.updatedAt;
      const key = getLimaParts(new Date(iso)).dateKey;
      const list = map.get(key) ?? [];
      list.push(pub);
      map.set(key, list);
    }

    return Array.from(map.entries());
  }, [publications]);

  if (publications.length === 0) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center rounded-xl border border-dashed border-border bg-card px-6 py-16 text-center">
        <CalendarX2 className="mb-2.5 size-7 text-muted-foreground/60" />
        <p className="text-sm font-medium text-foreground">
          No hay publicaciones que coincidan con los filtros
        </p>
        <p className="mt-1 text-xs text-muted-foreground">
          Ajusta el canal, plataforma, formato o estado en la barra superior.
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-1 flex-col gap-4">
      {groups.map(([dateKey, items]) => {
        const isToday = dateKey === todayKey;

        return (
          <section
            key={dateKey}
            className="overflow-hidden rounded-xl border border-border bg-card shadow-xs"
          >
            <div
              className={cn(
                "flex items-center justify-between border-b border-border px-4 py-2.5",
                isToday
                  ? "bg-teal-50/70 dark:bg-teal-500/10"
                  : "bg-secondary/45"
              )}
            >
              <div className="flex items-center gap-2">
                <h3 className="text-xs font-semibold text-foreground">
                  {formatLimaFullDayLabel(dateKey)}
                </h3>
                {isToday && (
                  <span className="rounded-full bg-(--editorial) px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-(--editorial-foreground)">
                    Hoy
                  </span>
                )}
              </div>
              <span className="font-mono text-[11px] text-muted-foreground tabular-nums">
                {items.length}{" "}
                {items.length === 1 ? "publicación" : "publicaciones"}
              </span>
            </div>

            <div className="divide-y divide-border/80">
              {items.map((pub) => {
                const ch = channelMap.get(pub.channelSlug);
                const pMeta = PLATFORM_META[pub.platform];
                const statusInfo = getStatusBadgeInfo(
                  pub.effectiveStatus,
                  pub.autoTransitioned
                );
                const timeIso = pub.scheduledAt ?? pub.publishedAt;
                const timeLabel = timeIso
                  ? formatLimaTime(timeIso)
                  : "Sin hora";
                const isInboxDraft = pub.effectiveStatus === "INBOX_DRAFT";
                const isMarking = markingId === pub.id;

                return (
                  <div
                    key={pub.id}
                    style={{ borderLeftColor: ch?.colorHex ?? "#0F766E" }}
                    className="flex flex-col gap-2.5 border-l-[3px] px-4 py-3 transition-colors duration-150 ease-out hover:bg-secondary/45 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <button
                      type="button"
                      onClick={() => onSelectPublication(pub)}
                      className="flex min-w-0 flex-1 items-start gap-3 text-left sm:items-center"
                    >
                      <span className="mt-0.5 w-14 shrink-0 font-mono text-xs font-semibold text-foreground tabular-nums sm:mt-0">
                        {timeLabel}
                      </span>

                      <span
                        className={cn(
                          "inline-flex shrink-0 items-center gap-1 rounded px-2 py-0.5 text-[11px] font-semibold",
                          pMeta.pillClass
                        )}
                      >
                        <PlatformIcon
                          platform={pub.platform}
                          className="size-3"
                        />
                        <span>{pMeta.short}</span>
                      </span>

                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium text-foreground break-words">
                          {pub.title}
                        </p>
                        <div className="mt-0.5 flex flex-wrap items-center gap-2 text-[11px] text-muted-foreground">
                          <span className="inline-flex items-center gap-1 font-medium text-foreground/80">
                            <span
                              className="size-2 rounded-full"
                              style={{
                                backgroundColor: ch?.colorHex ?? "#0F766E",
                              }}
                            />
                            {ch?.name ?? pub.channelSlug}
                          </span>
                          <span className="font-mono">{pub.format}</span>
                          {pub.episode?.voiceEngine && (
                            <span>· {pub.episode.voiceEngine}</span>
                          )}
                        </div>
                      </div>
                    </button>

                    <div className="flex flex-wrap items-center gap-2 pl-16 sm:pl-0">
                      <span
                        className={cn(
                          "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium",
                          statusInfo.badgeClass
                        )}
                      >
                        <span
                          className={cn(
                            "size-1.5 rounded-full",
                            statusInfo.dotClass
                          )}
                        />
                        {statusInfo.label}
                      </span>

                      {isInboxDraft && (
                        <Button
                          type="button"
                          size="sm"
                          disabled={isMarking}
                          onClick={() => onQuickPublish(pub)}
                          className="h-9 gap-1 bg-(--editorial) px-3 text-xs font-semibold text-(--editorial-foreground) hover:opacity-90 sm:h-8"
                        >
                          <Check className="size-3.5" />
                          <span>
                            {isMarking ? "Marcando…" : "✓ Publicado"}
                          </span>
                        </Button>
                      )}

                      {pub.permalink && (
                        <a
                          href={pub.permalink}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex size-8 items-center justify-center rounded-md border border-border text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
                          title="Abrir enlace en plataforma"
                        >
                          <ExternalLink className="size-3.5" />
                        </a>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        );
      })}
    </div>
  );
}
