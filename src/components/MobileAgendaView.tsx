"use client";

import { useMemo, useState } from "react";
import type { ChannelDTO, PublicationDTO } from "@/lib/types";
import { EventCard } from "@/components/EventCard";
import {
  formatLimaFullDayLabel,
  getLimaDateKey,
  getLimaDayNumber,
  getLimaParts,
  getLimaWeekdayShort,
} from "@/components/RealTimeClock";
import { cn } from "@/lib/utils";
import { CalendarX2, Inbox } from "lucide-react";

export interface MobileAgendaViewProps {
  weekDays: string[];
  publications: PublicationDTO[];
  inboxCount: number;
  channelMap: Map<string, ChannelDTO>;
  nowMs: number;
  markingId: number | null;
  onSelectPublication: (pub: PublicationDTO) => void;
  onQuickPublish: (pub: PublicationDTO) => void;
  onOpenInbox: () => void;
}

export function MobileAgendaView({
  weekDays,
  publications,
  inboxCount,
  channelMap,
  nowMs,
  markingId,
  onSelectPublication,
  onQuickPublish,
  onOpenInbox,
}: MobileAgendaViewProps) {
  const todayKey = useMemo(() => getLimaDateKey(new Date(nowMs)), [nowMs]);
  const [selectedDay, setSelectedDay] = useState<string>(() =>
    weekDays.includes(todayKey) ? todayKey : weekDays[0] ?? todayKey
  );

  const activeDay = weekDays.includes(selectedDay)
    ? selectedDay
    : weekDays.includes(todayKey)
      ? todayKey
      : weekDays[0] ?? todayKey;

  const byDay = useMemo(() => {
    const map = new Map<string, PublicationDTO[]>();
    for (const dayKey of weekDays) map.set(dayKey, []);

    for (const pub of publications) {
      const targetIso = pub.scheduledAt ?? pub.publishedAt;
      if (!targetIso) continue;
      if (pub.effectiveStatus === "INBOX_DRAFT" && !pub.scheduledAt) continue;
      const d = new Date(targetIso);
      if (Number.isNaN(d.getTime())) continue;
      const key = getLimaParts(d).dateKey;
      const list = map.get(key);
      if (list) list.push(pub);
    }

    for (const [, list] of map) {
      list.sort((a, b) => {
        const ta = new Date(
          a.scheduledAt ?? a.publishedAt ?? a.updatedAt
        ).getTime();
        const tb = new Date(
          b.scheduledAt ?? b.publishedAt ?? b.updatedAt
        ).getTime();
        return ta - tb || a.id - b.id;
      });
    }
    return map;
  }, [publications, weekDays]);

  const dayItems = byDay.get(activeDay) ?? [];

  return (
    <div className="flex flex-col gap-3 md:hidden">
      {/* Selector horizontal de días (>= 44px touch target) */}
      <div className="grid grid-cols-7 gap-1 rounded-xl border border-border bg-card p-1.5">
        {weekDays.map((dayKey) => {
          const isSelected = dayKey === activeDay;
          const isToday = dayKey === todayKey;
          const count = byDay.get(dayKey)?.length ?? 0;

          return (
            <button
              key={dayKey}
              type="button"
              onClick={() => setSelectedDay(dayKey)}
              className={cn(
                "flex min-h-[48px] flex-col items-center justify-center gap-0.5 rounded-lg px-1 py-1.5 transition-colors duration-150 ease-out",
                isSelected
                  ? "bg-(--editorial) text-(--editorial-foreground)"
                  : isToday
                    ? "bg-secondary text-foreground"
                    : "text-muted-foreground hover:bg-secondary/70"
              )}
            >
              <span className="text-[10px] font-semibold uppercase">
                {getLimaWeekdayShort(dayKey)}
              </span>
              <span className="text-sm font-semibold tabular-nums">
                {getLimaDayNumber(dayKey)}
              </span>
              <span
                className={cn(
                  "size-1.5 rounded-full",
                  count > 0
                    ? isSelected
                      ? "bg-white"
                      : "bg-(--editorial)"
                    : "bg-transparent"
                )}
              />
            </button>
          );
        })}
      </div>

      {/* Acceso rápido al Dock de Inbox TikTok desde móvil */}
      {inboxCount > 0 && (
        <button
          type="button"
          onClick={onOpenInbox}
          className="flex min-h-[44px] items-center justify-between rounded-xl border border-amber-300/70 bg-amber-50/80 px-3.5 py-2 text-left text-xs font-medium text-amber-900 dark:border-amber-500/35 dark:bg-amber-500/15 dark:text-amber-200"
        >
          <span className="flex items-center gap-2">
            <Inbox className="size-4 shrink-0" />
            <span>
              <strong>{inboxCount}</strong> borradores en Inbox TikTok
            </span>
          </span>
          <span className="font-semibold underline underline-offset-2">
            Abrir
          </span>
        </button>
      )}

      {/* Encabezado del día activo */}
      <div className="flex items-center justify-between px-0.5">
        <h2 className="text-sm font-semibold text-foreground">
          {formatLimaFullDayLabel(activeDay)}
        </h2>
        <span className="text-xs text-muted-foreground tabular-nums">
          {dayItems.length}{" "}
          {dayItems.length === 1 ? "publicación" : "publicaciones"}
        </span>
      </div>

      {/* Lista vertical de tarjetas táctiles */}
      {dayItems.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border bg-card px-4 py-12 text-center">
          <CalendarX2 className="mb-2 size-6 text-muted-foreground/60" />
          <p className="text-sm font-medium text-foreground">
            Día libre de programaciones
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            Selecciona otro día de la semana o revisa tu Inbox TikTok.
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-2.5 pb-4">
          {dayItems.map((pub) => (
            <EventCard
              key={pub.id}
              publication={pub}
              channel={channelMap.get(pub.channelSlug)}
              markingId={markingId}
              onSelect={onSelectPublication}
              onQuickPublish={onQuickPublish}
            />
          ))}
        </div>
      )}
    </div>
  );
}
