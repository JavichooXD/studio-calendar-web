"use client";

import type { QuotaSnapshotDTO } from "@/lib/types";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { PlatformIcon } from "@/components/calendar-meta";
import { AudioWaveform, CalendarClock } from "lucide-react";

export interface QuotaBarProps {
  quota: QuotaSnapshotDTO | null;
  scheduledYoutubeUnits: number;
}

export function QuotaBar({ quota, scheduledYoutubeUnits }: QuotaBarProps) {
  const used = quota?.youtubeUsedUnits ?? 0;
  const limit = quota?.youtubeDailyLimit ?? 10000;
  const pct = limit > 0 ? Math.min(100, Math.round((used / limit) * 100)) : 0;
  const ttsCalls = quota?.geminiTtsCalls ?? 0;
  const ttsChars = quota?.geminiTtsChars ?? 0;

  const barColor =
    pct >= 85
      ? "bg-red-500"
      : pct >= 60
        ? "bg-amber-500"
        : "bg-(--editorial)";

  return (
    <div className="flex flex-wrap items-center gap-2 text-xs tabular-nums">
      {/* Cuota API real usada hoy */}
      <Tooltip>
        <TooltipTrigger className="inline-flex cursor-default items-center gap-2 rounded-lg border border-border bg-card px-2.5 py-1">
          <PlatformIcon platform="youtube" className="size-3.5 shrink-0 text-red-600 dark:text-red-400" />
          <span className="text-[11px] font-medium text-muted-foreground">
            API hoy
          </span>
          <span className="font-mono text-[11px] font-semibold text-foreground">
            {used.toLocaleString("es-PE")} / {limit.toLocaleString("es-PE")} u
          </span>
          <div className="h-1.5 w-14 overflow-hidden rounded-full bg-secondary">
            <div
              className={`h-full rounded-full transition-all duration-300 ease-out ${barColor}`}
              style={{ width: `${pct}%` }}
            />
          </div>
        </TooltipTrigger>
        <TooltipContent side="bottom">
          Cuota real consumida hoy en YouTube Data API v3 ({pct}% del límite diario gratuito de {limit.toLocaleString("es-PE")} u).
        </TooltipContent>
      </Tooltip>

      {/* Estimado programado */}
      <Tooltip>
        <TooltipTrigger className="inline-flex cursor-default items-center gap-1.5 rounded-lg border border-border bg-secondary/60 px-2.5 py-1">
          <CalendarClock className="size-3.5 shrink-0 text-muted-foreground" />
          <span className="text-[11px] text-muted-foreground">Prog. rango</span>
          <span className="font-mono text-[11px] font-semibold text-foreground">
            ~{scheduledYoutubeUnits.toLocaleString("es-PE")} u
          </span>
        </TooltipTrigger>
        <TooltipContent side="bottom">
          Estimado programado en el rango visible (~1,600 u por subida YouTube pendiente). No consume cuota hoy porque los videos ya fueron cargados.
        </TooltipContent>
      </Tooltip>

      {/* Gemini TTS */}
      <div
        className="hidden items-center gap-1.5 rounded-lg border border-border bg-card px-2.5 py-1 sm:inline-flex"
        title="Consumo diario de Gemini TTS"
      >
        <AudioWaveform className="size-3.5 shrink-0 text-(--editorial)" />
        <span className="text-[11px] text-muted-foreground">TTS</span>
        <span className="font-mono text-[11px] font-semibold text-foreground">
          {ttsCalls}
        </span>
        <span className="text-[11px] text-muted-foreground">
          · {ttsChars.toLocaleString("es-PE")} ch
        </span>
      </div>
    </div>
  );
}
