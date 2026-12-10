"use client";

import type {
  ChannelDTO,
  Platform,
  PublicationStatus,
  VideoFormat,
} from "@/lib/types";
import { PLATFORM_META, PlatformIcon } from "@/components/calendar-meta";
import { cn } from "@/lib/utils";
import { RotateCcw } from "lucide-react";

export interface CalendarFilters {
  channel: string;
  platform: Platform | "all";
  format: VideoFormat | "all";
  status: PublicationStatus | "all";
}

export const EMPTY_FILTERS: CalendarFilters = {
  channel: "all",
  platform: "all",
  format: "all",
  status: "all",
};

const PLATFORMS: Platform[] = ["youtube", "facebook", "instagram", "tiktok"];

const STATUS_OPTIONS: Array<{
  value: PublicationStatus;
  label: string;
  dotClass: string;
}> = [
  { value: "SCHEDULED", label: "Programado", dotClass: "bg-sky-500" },
  { value: "PUBLISHED", label: "Publicado", dotClass: "bg-teal-600" },
  { value: "INBOX_DRAFT", label: "Inbox TikTok", dotClass: "bg-amber-500" },
  { value: "PLANNED", label: "Planificado", dotClass: "bg-stone-400" },
  { value: "FAILED", label: "Error", dotClass: "bg-red-500" },
];

export interface FilterBarProps {
  channels: ChannelDTO[];
  filters: CalendarFilters;
  onChange: (next: CalendarFilters) => void;
  totalCount: number;
  filteredCount: number;
}

export function FilterBar({
  channels,
  filters,
  onChange,
  totalCount,
  filteredCount,
}: FilterBarProps) {
  const hasActiveFilter =
    filters.channel !== "all" ||
    filters.platform !== "all" ||
    filters.format !== "all" ||
    filters.status !== "all";

  return (
    <div className="flex flex-wrap items-center gap-1.5 text-xs">
      {/* Canal */}
      <div className="flex flex-wrap items-center gap-1">
        <button
          type="button"
          onClick={() => onChange({ ...filters, channel: "all" })}
          className={cn(
            "h-7 rounded-md border px-2.5 text-[11px] font-medium transition-colors duration-150 ease-out",
            filters.channel === "all"
              ? "border-foreground bg-foreground text-background"
              : "border-border bg-card text-muted-foreground hover:bg-secondary hover:text-foreground"
          )}
        >
          Todos
        </button>
        {channels.map((ch) => {
          const active = filters.channel === ch.slug;
          return (
            <button
              key={ch.slug}
              type="button"
              onClick={() =>
                onChange({ ...filters, channel: active ? "all" : ch.slug })
              }
              className={cn(
                "inline-flex h-7 items-center gap-1.5 rounded-md border px-2.5 text-[11px] font-medium transition-colors duration-150 ease-out",
                active
                  ? "border-foreground bg-foreground text-background"
                  : "border-border bg-card text-foreground hover:bg-secondary"
              )}
            >
              <span
                className="size-2 shrink-0 rounded-full"
                style={{ backgroundColor: ch.colorHex }}
              />
              <span>{ch.name}</span>
            </button>
          );
        })}
      </div>

      <span className="hidden h-4 w-px bg-border sm:inline-block" />

      {/* Red social */}
      <div className="flex flex-wrap items-center gap-1">
        {PLATFORMS.map((p) => {
          const meta = PLATFORM_META[p];
          const active = filters.platform === p;
          return (
            <button
              key={p}
              type="button"
              onClick={() =>
                onChange({ ...filters, platform: active ? "all" : p })
              }
              className={cn(
                "inline-flex h-7 items-center gap-1 rounded-md border px-2 text-[11px] font-medium transition-colors duration-150 ease-out",
                active
                  ? "border-foreground bg-foreground text-background"
                  : "border-border bg-card text-muted-foreground hover:bg-secondary hover:text-foreground"
              )}
            >
              <PlatformIcon
                platform={p}
                className={cn("size-3", active ? "text-background" : meta.iconClass)}
              />
              <span>{meta.short}</span>
            </button>
          );
        })}
      </div>

      <span className="hidden h-4 w-px bg-border sm:inline-block" />

      {/* Formato */}
      <div className="flex items-center gap-1">
        {(
          [
            { value: "9:16", label: "9:16" },
            { value: "16:9", label: "16:9" },
          ] as const
        ).map((fmt) => {
          const active = filters.format === fmt.value;
          return (
            <button
              key={fmt.value}
              type="button"
              onClick={() =>
                onChange({
                  ...filters,
                  format: active ? "all" : fmt.value,
                })
              }
              className={cn(
                "h-7 rounded-md border px-2 font-mono text-[11px] font-medium tabular-nums transition-colors duration-150 ease-out",
                active
                  ? "border-foreground bg-foreground text-background"
                  : "border-border bg-card text-muted-foreground hover:bg-secondary hover:text-foreground"
              )}
            >
              {fmt.label}
            </button>
          );
        })}
      </div>

      <span className="hidden h-4 w-px bg-border lg:inline-block" />

      {/* Estado */}
      <div className="flex flex-wrap items-center gap-1">
        {STATUS_OPTIONS.map((st) => {
          const active = filters.status === st.value;
          return (
            <button
              key={st.value}
              type="button"
              onClick={() =>
                onChange({
                  ...filters,
                  status: active ? "all" : st.value,
                })
              }
              className={cn(
                "inline-flex h-7 items-center gap-1.5 rounded-md border px-2 text-[11px] font-medium transition-colors duration-150 ease-out",
                active
                  ? "border-foreground bg-foreground text-background"
                  : "border-border bg-card text-muted-foreground hover:bg-secondary hover:text-foreground"
              )}
            >
              <span className={cn("size-1.5 rounded-full", st.dotClass)} />
              <span>{st.label}</span>
            </button>
          );
        })}
      </div>

      <div className="ml-auto flex items-center gap-2">
        {hasActiveFilter && (
          <button
            type="button"
            onClick={() => onChange(EMPTY_FILTERS)}
            className="inline-flex h-7 items-center gap-1 rounded-md border border-border bg-card px-2 text-[11px] font-medium text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
          >
            <RotateCcw className="size-3" />
            <span>Limpiar</span>
          </button>
        )}
        <span className="text-[11px] text-muted-foreground tabular-nums">
          <strong className="font-semibold text-foreground">{filteredCount}</strong>/{totalCount}
        </span>
      </div>
    </div>
  );
}
