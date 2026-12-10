"use client";

import { useMemo } from "react";
import type { ChannelDTO, PublicationDTO } from "@/lib/types";
import { EventCard } from "@/components/EventCard";
import { estimateYoutubeQuotaUnits } from "@/components/calendar-meta";
import {
  getLimaDateKey,
  getLimaDayNumber,
  getLimaParts,
  getLimaWeekdayShort,
} from "@/components/RealTimeClock";
import { cn } from "@/lib/utils";
import { CalendarX2 } from "lucide-react";

const START_HOUR = 8;
const END_HOUR = 22;
const HOURS = Array.from(
  { length: END_HOUR - START_HOUR + 1 },
  (_, i) => START_HOUR + i
);

export interface WeeklyGridProps {
  weekDays: string[];
  publications: PublicationDTO[];
  channelMap: Map<string, ChannelDTO>;
  nowMs: number;
  markingId: number | null;
  onSelectPublication: (pub: PublicationDTO) => void;
  onQuickPublish: (pub: PublicationDTO) => void;
}

export function WeeklyGrid({
  weekDays,
  publications,
  channelMap,
  nowMs,
  markingId,
  onSelectPublication,
  onQuickPublish,
}: WeeklyGridProps) {
  const nowParts = useMemo(() => getLimaParts(new Date(nowMs)), [nowMs]);
  const todayKey = nowParts.dateKey;
  const currentHour = nowParts.hour;
  const currentMinute = nowParts.minute;
  const showNowLineInGrid =
    currentHour >= START_HOUR && currentHour <= END_HOUR;
  const minuteFractionPercent = Math.min(
    98,
    Math.max(2, (currentMinute / 60) * 100)
  );

  const { dayStats, byCell, extraHoursByDay, timedTotal } = useMemo(() => {
    const statsMap = new Map<
      string,
      { count: number; ytUnits: number; items: PublicationDTO[] }
    >();
    for (const d of weekDays) {
      statsMap.set(d, { count: 0, ytUnits: 0, items: [] });
    }

    const cellMap = new Map<string, PublicationDTO[]>();
    const extraMap = new Map<string, PublicationDTO[]>();
    let totalTimed = 0;

    for (const pub of publications) {
      const targetIso = pub.scheduledAt ?? pub.publishedAt;
      if (!targetIso) continue;
      if (pub.effectiveStatus === "INBOX_DRAFT" && !pub.scheduledAt) continue;

      const d = new Date(targetIso);
      if (Number.isNaN(d.getTime())) continue;
      const parts = getLimaParts(d);
      if (!statsMap.has(parts.dateKey)) continue;

      totalTimed += 1;
      const dayBucket = statsMap.get(parts.dateKey)!;
      dayBucket.count += 1;
      dayBucket.items.push(pub);

      if (parts.hour >= START_HOUR && parts.hour <= END_HOUR) {
        const key = `${parts.dateKey}__${parts.hour}`;
        const list = cellMap.get(key) ?? [];
        list.push(pub);
        cellMap.set(key, list);
      } else {
        const list = extraMap.get(parts.dateKey) ?? [];
        list.push(pub);
        extraMap.set(parts.dateKey, list);
      }
    }

    for (const [, stat] of statsMap) {
      stat.ytUnits = estimateYoutubeQuotaUnits(stat.items);
    }

    const sortByTime = (a: PublicationDTO, b: PublicationDTO) => {
      const ta = new Date(
        a.scheduledAt ?? a.publishedAt ?? a.updatedAt
      ).getTime();
      const tb = new Date(
        b.scheduledAt ?? b.publishedAt ?? b.updatedAt
      ).getTime();
      return ta - tb || a.id - b.id;
    };

    for (const [, list] of cellMap) list.sort(sortByTime);
    for (const [, list] of extraMap) list.sort(sortByTime);

    return {
      dayStats: statsMap,
      byCell: cellMap,
      extraHoursByDay: extraMap,
      timedTotal: totalTimed,
    };
  }, [publications, weekDays]);

  const hasExtraHours = useMemo(() => {
    for (const [, list] of extraHoursByDay) {
      if (list.length > 0) return true;
    }
    return false;
  }, [extraHoursByDay]);

  return (
    <div className="hidden md:flex md:flex-1 md:flex-col md:overflow-hidden md:rounded-xl md:border md:border-border md:bg-card md:shadow-xs">
      <div className="max-h-[calc(100dvh-165px)] flex-1 overflow-auto">
        <div className="min-w-[820px]">
          {/* Encabezado sticky LUN–DOM */}
          <div className="sticky top-0 z-20 grid grid-cols-[64px_repeat(7,minmax(0,1fr))] border-b border-border bg-card/98 backdrop-blur-sm">
            <div className="flex flex-col items-center justify-center border-r border-border px-1.5 py-2.5 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground tabular-nums">
              <span>Lima</span>
              <span>-05:00</span>
            </div>

            {weekDays.map((dateKey) => {
              const isToday = dateKey === todayKey;
              const stat = dayStats.get(dateKey) ?? {
                count: 0,
                ytUnits: 0,
                items: [],
              };
              const weekday = getLimaWeekdayShort(dateKey);
              const dayNum = getLimaDayNumber(dateKey);

              return (
                <div
                  key={dateKey}
                  className={cn(
                    "flex flex-col gap-1 border-r border-border px-2 py-2.5 last:border-r-0",
                    isToday && "bg-teal-50/70 dark:bg-teal-500/8"
                  )}
                >
                  <div className="flex items-center justify-between gap-1">
                    <div className="flex items-center gap-1.5">
                      <span
                        className={cn(
                          "text-[11px] font-semibold uppercase tracking-wide",
                          isToday
                            ? "text-(--editorial)"
                            : "text-muted-foreground"
                        )}
                      >
                        {weekday}
                      </span>
                      <span
                        className={cn(
                          "inline-flex size-6 items-center justify-center rounded-full text-xs font-semibold tabular-nums",
                          isToday
                            ? "bg-(--editorial) text-(--editorial-foreground)"
                            : "text-foreground"
                        )}
                      >
                        {dayNum}
                      </span>
                    </div>
                    <span className="text-[10px] font-medium text-muted-foreground tabular-nums">
                      {stat.count} pub.
                    </span>
                  </div>

                  <div className="flex items-center justify-between text-[10px] text-muted-foreground tabular-nums">
                    <span>
                      {stat.ytUnits > 0
                        ? `~${stat.ytUnits.toLocaleString("es-PE")} u YT`
                        : "Sin cuota YT"}
                    </span>
                    <span className="font-mono">{dateKey.slice(5)}</span>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Fila opcional solo si hay publicaciones programadas fuera de 08–22 */}
          {hasExtraHours && (
            <div className="grid grid-cols-[64px_repeat(7,minmax(0,1fr))] border-b border-border bg-secondary/40">
              <div className="flex items-center justify-center border-r border-border px-1.5 py-2 text-center text-[10px] font-medium text-muted-foreground">
                Fuera 08–22
              </div>
              {weekDays.map((dateKey) => {
                const items = extraHoursByDay.get(dateKey) ?? [];
                return (
                  <div
                    key={dateKey}
                    className="flex flex-col gap-1.5 border-r border-border p-1.5 last:border-r-0"
                  >
                    {items.map((pub) => (
                      <EventCard
                        key={pub.id}
                        publication={pub}
                        channel={channelMap.get(pub.channelSlug)}
                        compact
                        markingId={markingId}
                        onSelect={onSelectPublication}
                        onQuickPublish={onQuickPublish}
                      />
                    ))}
                  </div>
                );
              })}
            </div>
          )}

          {/* Banner sutil cuando la semana no tiene publicaciones con hora */}
          {timedTotal === 0 && (
            <div className="flex items-center justify-center gap-2 border-b border-border bg-secondary/35 px-4 py-2.5 text-xs text-muted-foreground">
              <CalendarX2 className="size-3.5" />
              <span>
                No hay publicaciones programadas con horario en esta semana.
              </span>
            </div>
          )}

          {/* Franjas horarias 08:00 – 22:00 */}
          <div className="divide-y divide-border/80">
            {HOURS.map((hour) => {
              const hourLabel = `${String(hour).padStart(2, "0")}:00`;
              const isCurrentHourRow = showNowLineInGrid && hour === currentHour;

              return (
                <div
                  key={hour}
                  className="relative grid min-h-[76px] grid-cols-[64px_repeat(7,minmax(0,1fr))]"
                >
                  <div className="flex items-start justify-end border-r border-border px-2 pt-2 font-mono text-[11px] font-medium text-muted-foreground tabular-nums">
                    <span>{hourLabel}</span>
                  </div>

                  {weekDays.map((dateKey) => {
                    const isToday = dateKey === todayKey;
                    const cellItems = byCell.get(`${dateKey}__${hour}`) ?? [];

                    return (
                      <div
                        key={dateKey}
                        className={cn(
                          "relative flex min-w-0 flex-col gap-1.5 border-r border-border p-1.5 last:border-r-0",
                          isToday && "bg-teal-50/35 dark:bg-teal-500/4"
                        )}
                      >
                        {/* Línea roja de hora actual en tiempo real */}
                        {isCurrentHourRow && isToday && (
                          <div
                            className="pointer-events-none absolute inset-x-0 z-10 flex items-center"
                            style={{ top: `${minuteFractionPercent}%` }}
                          >
                            <span className="-ml-1.5 size-2.5 shrink-0 rounded-full bg-(--live) ring-2 ring-card" />
                            <div className="h-[2px] flex-1 bg-(--live)" />
                            <span className="mr-1 rounded bg-(--live) px-1 py-0.5 font-mono text-[9px] font-bold leading-none text-white tabular-nums">
                              {`${String(currentHour).padStart(2, "0")}:${String(currentMinute).padStart(2, "0")}`}
                            </span>
                          </div>
                        )}

                        {cellItems.map((pub) => (
                          <EventCard
                            key={pub.id}
                            publication={pub}
                            channel={channelMap.get(pub.channelSlug)}
                            compact
                            markingId={markingId}
                            onSelect={onSelectPublication}
                            onQuickPublish={onQuickPublish}
                          />
                        ))}
                      </div>
                    );
                  })}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Pie informativo */}
      <div className="flex items-center justify-between border-t border-border bg-secondary/40 px-3 py-1.5 text-[11px] text-muted-foreground tabular-nums">
        <span>
          Hoy (Lima -05:00): <strong className="text-foreground">{getLimaDateKey(new Date(nowMs))}</strong>
        </span>
        <span>
          Mostrando {timedTotal} publicaciones con horario en la semana
        </span>
      </div>
    </div>
  );
}
