"use client";

import { useMemo, useState } from "react";
import type { ChannelDTO, PublicationDTO } from "@/lib/types";
import {
  getStatusBadgeInfo,
  PLATFORM_META,
  PlatformIcon,
} from "@/components/calendar-meta";
import {
  formatLimaMonthLabel,
  formatLimaTime,
  getLimaDateKey,
  getLimaDayNumber,
  getLimaParts,
} from "@/components/RealTimeClock";
import { cn } from "@/lib/utils";
import { X } from "lucide-react";

const WEEKDAY_HEADERS = ["LUN", "MAR", "MIÉ", "JUE", "VIE", "SÁB", "DOM"];
const MAX_VISIBLE_CHIPS = 3;

export interface MonthGridProps {
  year: number;
  month: number;
  monthDays: string[];
  publications: PublicationDTO[];
  channelMap: Map<string, ChannelDTO>;
  nowMs: number;
  onSelectPublication: (pub: PublicationDTO) => void;
}

export function MonthGrid({
  year,
  month,
  monthDays,
  publications,
  channelMap,
  nowMs,
  onSelectPublication,
}: MonthGridProps) {
  const todayKey = useMemo(() => getLimaDateKey(new Date(nowMs)), [nowMs]);
  const monthLabel = useMemo(
    () => formatLimaMonthLabel(year, month),
    [year, month]
  );
  const [popoverDay, setPopoverDay] = useState<string | null>(null);

  const byDay = useMemo(() => {
    const map = new Map<string, PublicationDTO[]>();
    for (const dayKey of monthDays) {
      map.set(dayKey, []);
    }
    for (const pub of publications) {
      const iso = pub.scheduledAt ?? pub.publishedAt ?? pub.updatedAt;
      const d = new Date(iso);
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
  }, [monthDays, publications]);

  const popoverItems = popoverDay ? byDay.get(popoverDay) ?? [] : [];

  return (
    <div className="relative hidden md:block md:flex-1 md:overflow-hidden md:rounded-xl md:border md:border-border md:bg-card md:shadow-xs">
      {/* Cabecera del mes sin capitalize que rompa "de" */}
      <div className="flex items-center justify-between border-b border-border bg-secondary/35 px-4 py-2.5">
        <h2 className="text-sm font-semibold tracking-tight text-foreground">
          {monthLabel}
        </h2>
        <span className="text-[11px] text-muted-foreground tabular-nums">
          Horario America/Lima (-05:00)
        </span>
      </div>

      {/* Cabecera LUN–DOM ajustada para que DOM nunca se recorte en 768px */}
      <div className="grid grid-cols-7 border-b border-border bg-card">
        {WEEKDAY_HEADERS.map((wd) => (
          <div
            key={wd}
            className="min-w-0 border-r border-border py-2 text-center text-[11px] font-semibold tracking-wider text-muted-foreground last:border-r-0"
          >
            {wd}
          </div>
        ))}
      </div>

      {/* Celdas del mes */}
      <div className="grid grid-cols-7">
        {monthDays.map((dateKey) => {
          const cellMonth = Number(dateKey.slice(5, 7));
          const inCurrentMonth = cellMonth === month;
          const isToday = dateKey === todayKey;
          const items = byDay.get(dateKey) ?? [];
          const visibleItems = items.slice(0, MAX_VISIBLE_CHIPS);
          const hiddenCount = Math.max(0, items.length - MAX_VISIBLE_CHIPS);

          return (
            <div
              key={dateKey}
              className={cn(
                "relative flex min-h-[118px] min-w-0 flex-col gap-1 border-r border-b border-border p-1.5 [&:nth-child(7n)]:border-r-0",
                !inCurrentMonth && "bg-secondary/40 opacity-65",
                isToday && "bg-teal-50/50 dark:bg-teal-500/6"
              )}
            >
              <div className="flex items-center justify-between gap-1 px-0.5">
                <span
                  className={cn(
                    "inline-flex size-6 items-center justify-center rounded-full text-xs font-semibold tabular-nums",
                    isToday
                      ? "bg-(--editorial) text-(--editorial-foreground)"
                      : "text-foreground"
                  )}
                >
                  {getLimaDayNumber(dateKey)}
                </span>
                {items.length > 0 && (
                  <span className="font-mono text-[10px] text-muted-foreground tabular-nums">
                    {items.length}
                  </span>
                )}
              </div>

              <div className="flex min-w-0 flex-col gap-1">
                {visibleItems.map((pub) => {
                  const ch = channelMap.get(pub.channelSlug);
                  const pMeta = PLATFORM_META[pub.platform];
                  const st = getStatusBadgeInfo(
                    pub.effectiveStatus,
                    pub.autoTransitioned
                  );
                  const timeIso = pub.scheduledAt ?? pub.publishedAt;
                  const timeLabel = timeIso
                    ? formatLimaTime(timeIso)
                    : "Inbox";

                  return (
                    <button
                      key={pub.id}
                      type="button"
                      onClick={() => onSelectPublication(pub)}
                      style={{ borderLeftColor: ch?.colorHex ?? "#0F766E" }}
                      className="flex min-w-0 items-center gap-1 rounded border border-border border-l-[3px] bg-card px-1.5 py-1 text-left text-[11px] transition-colors duration-150 ease-out hover:bg-secondary/70"
                      title={`${timeLabel} · ${pub.title}`}
                    >
                      <PlatformIcon
                        platform={pub.platform}
                        className={cn("size-3 shrink-0", pMeta.iconClass)}
                      />
                      <span className="shrink-0 font-mono text-[10px] text-muted-foreground tabular-nums">
                        {timeLabel}
                      </span>
                      <span className="min-w-0 flex-1 truncate font-medium text-foreground">
                        {pub.title}
                      </span>
                      <span
                        className={cn(
                          "size-1.5 shrink-0 rounded-full",
                          st.dotClass
                        )}
                      />
                    </button>
                  );
                })}

                {hiddenCount > 0 && (
                  <button
                    type="button"
                    onClick={() =>
                      setPopoverDay(popoverDay === dateKey ? null : dateKey)
                    }
                    className="rounded border border-border bg-secondary/70 px-1.5 py-0.5 text-left font-mono text-[10px] font-semibold text-foreground transition-colors hover:bg-secondary tabular-nums"
                  >
                    +{hiddenCount} más
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Popover para "+N más" */}
      {popoverDay && (
        <div
          className="fixed inset-0 z-40 flex items-center justify-center bg-black/25 p-4 backdrop-blur-[1px]"
          onClick={() => setPopoverDay(null)}
        >
          <div
            className="w-full max-w-md rounded-xl border border-border bg-popover p-4 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-3 flex items-center justify-between border-b border-border pb-2">
              <div>
                <h3 className="text-sm font-semibold text-foreground tabular-nums">
                  Publicaciones del {popoverDay}
                </h3>
                <p className="text-[11px] text-muted-foreground">
                  {popoverItems.length} elementos en America/Lima (-05:00)
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPopoverDay(null)}
                className="inline-flex size-7 items-center justify-center rounded-md text-muted-foreground hover:bg-secondary hover:text-foreground"
                aria-label="Cerrar lista del día"
              >
                <X className="size-4" />
              </button>
            </div>

            <div className="flex max-h-[60dvh] flex-col gap-2 overflow-y-auto">
              {popoverItems.map((pub) => {
                const ch = channelMap.get(pub.channelSlug);
                const pMeta = PLATFORM_META[pub.platform];
                const st = getStatusBadgeInfo(
                  pub.effectiveStatus,
                  pub.autoTransitioned
                );
                const timeIso = pub.scheduledAt ?? pub.publishedAt;
                const timeLabel = timeIso
                  ? formatLimaTime(timeIso)
                  : "Sin hora";

                return (
                  <button
                    key={pub.id}
                    type="button"
                    onClick={() => {
                      setPopoverDay(null);
                      onSelectPublication(pub);
                    }}
                    style={{ borderLeftColor: ch?.colorHex ?? "#0F766E" }}
                    className="flex items-start gap-2.5 rounded-lg border border-border border-l-[3px] bg-card p-2.5 text-left transition-colors hover:bg-secondary/70"
                  >
                    <PlatformIcon
                      platform={pub.platform}
                      className={cn("mt-0.5 size-4 shrink-0", pMeta.iconClass)}
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-[11px] font-semibold text-muted-foreground tabular-nums">
                          {timeLabel} · {pMeta.label}
                        </span>
                        <span
                          className={cn(
                            "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-medium",
                            st.badgeClass
                          )}
                        >
                          <span
                            className={cn("size-1.5 rounded-full", st.dotClass)}
                          />
                          {st.label}
                        </span>
                      </div>
                      <p className="mt-1 text-xs font-medium text-foreground break-words">
                        {pub.title}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
