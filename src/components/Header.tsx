"use client";

import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Inbox,
  LayoutGrid,
  List,
  Lock,
  Moon,
  RefreshCw,
  ShieldCheck,
  Sun,
} from "lucide-react";
import type { ChannelDTO, QuotaSnapshotDTO } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { RealTimeClock } from "@/components/RealTimeClock";
import { QuotaBar } from "@/components/QuotaBar";
import { FilterBar, type CalendarFilters } from "@/components/FilterBar";
import { cn } from "@/lib/utils";

export type CalendarViewMode = "week" | "month" | "list";

export interface HeaderProps {
  view: CalendarViewMode;
  onViewChange: (view: CalendarViewMode) => void;
  rangeLabel: string;
  onPrev: () => void;
  onToday: () => void;
  onNext: () => void;
  quota: QuotaSnapshotDTO | null;
  scheduledYoutubeUnits: number;
  isSyncing: boolean;
  onSync: () => void;
  theme: "light" | "dark";
  onToggleTheme: () => void;
  inboxCount: number;
  inboxOpen: boolean;
  onToggleInbox: () => void;
  ownerUnlocked: boolean;
  pinRequired: boolean;
  onOpenPinModal: () => void;
  channels: ChannelDTO[];
  filters: CalendarFilters;
  onFiltersChange: (next: CalendarFilters) => void;
  totalCount: number;
  filteredCount: number;
}

export function Header({
  view,
  onViewChange,
  rangeLabel,
  onPrev,
  onToday,
  onNext,
  quota,
  scheduledYoutubeUnits,
  isSyncing,
  onSync,
  theme,
  onToggleTheme,
  inboxCount,
  inboxOpen,
  onToggleInbox,
  ownerUnlocked,
  pinRequired,
  onOpenPinModal,
  channels,
  filters,
  onFiltersChange,
  totalCount,
  filteredCount,
}: HeaderProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-border bg-card/95 backdrop-blur-md">
      <div className="mx-auto flex max-w-[1680px] flex-col gap-2 px-3 py-2.5 sm:px-5">
        {/* Fila 1: Marca, navegación, vista y acciones */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
            {/* Marca */}
            <div className="flex items-center gap-2">
              <div className="flex size-8 items-center justify-center rounded-lg border border-border bg-secondary text-foreground">
                <CalendarDays className="size-4 text-(--editorial)" />
              </div>
              <div className="leading-tight">
                <div className="flex items-center gap-1.5">
                  <span className="text-sm font-semibold tracking-tight text-foreground">
                    Studio Calendar
                  </span>
                  <span className="hidden rounded border border-border bg-secondary px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground sm:inline-block">
                    Editorial
                  </span>
                </div>
                <p className="hidden text-[11px] text-muted-foreground lg:block">
                  America/Lima · Tiempo real
                </p>
              </div>
            </div>

            {/* Navegación temporal */}
            <div className="flex items-center gap-1">
              <div className="inline-flex h-8 items-center rounded-lg border border-border bg-background p-0.5">
                <button
                  type="button"
                  onClick={onPrev}
                  aria-label="Anterior"
                  className="inline-flex size-7 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
                >
                  <ChevronLeft className="size-4" />
                </button>
                <button
                  type="button"
                  onClick={onToday}
                  className="h-7 rounded-md px-2.5 text-xs font-medium text-foreground transition-colors hover:bg-secondary"
                >
                  Hoy
                </button>
                <button
                  type="button"
                  onClick={onNext}
                  aria-label="Siguiente"
                  className="inline-flex size-7 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
                >
                  <ChevronRight className="size-4" />
                </button>
              </div>

              <h1 className="ml-1 text-sm font-semibold tracking-tight text-foreground tabular-nums sm:text-base">
                {rangeLabel}
              </h1>
            </div>
          </div>

          {/* Derecha: Vistas + Dock + PIN + Reloj + Tema + Sync */}
          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
            {/* Conmutador Semana / Mes / Lista */}
            <div
              className="inline-flex h-8 items-center rounded-lg border border-border bg-secondary/70 p-0.5"
              role="tablist"
              aria-label="Cambiar vista de calendario"
            >
              {(
                [
                  { id: "week", label: "Semana", Icon: CalendarDays },
                  { id: "month", label: "Mes", Icon: LayoutGrid },
                  { id: "list", label: "Lista", Icon: List },
                ] as const
              ).map(({ id, label, Icon }) => {
                const active = view === id;
                return (
                  <button
                    key={id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => onViewChange(id)}
                    className={cn(
                      "inline-flex h-7 items-center gap-1.5 rounded-md px-2.5 text-xs font-medium transition-all duration-150 ease-out",
                      active
                        ? "bg-card text-foreground shadow-xs"
                        : "text-muted-foreground hover:text-foreground"
                    )}
                  >
                    <Icon className="size-3.5" />
                    <span>{label}</span>
                  </button>
                );
              })}
            </div>

            {/* Botón Dock Inbox TikTok */}
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onToggleInbox}
              className={cn(
                "h-8 gap-1.5 px-2.5 text-xs",
                inboxOpen &&
                  "border-amber-400/70 bg-amber-50/80 text-amber-900 dark:border-amber-500/40 dark:bg-amber-500/15 dark:text-amber-200"
              )}
              title="Mostrar u ocultar bandeja Inbox TikTok / Sin hora"
            >
              <Inbox className="size-3.5 text-amber-600 dark:text-amber-400" />
              <span className="hidden sm:inline">Inbox</span>
              <span className="inline-flex min-w-5 items-center justify-center rounded-full bg-amber-500/15 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-amber-800 tabular-nums dark:text-amber-300">
                {inboxCount}
              </span>
            </Button>

            {/* Botón Modo Dueño / PIN */}
            {pinRequired && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={onOpenPinModal}
                className={cn(
                  "h-8 gap-1.5 px-2.5 text-xs",
                  ownerUnlocked
                    ? "border-teal-300 bg-teal-50/70 text-teal-800 dark:border-teal-500/30 dark:bg-teal-500/10 dark:text-teal-300"
                    : "text-muted-foreground"
                )}
                title={
                  ownerUnlocked
                    ? "Modo Dueño activo en esta sesión"
                    : "Desbloquear con PIN para editar o ver rutas locales"
                }
              >
                {ownerUnlocked ? (
                  <ShieldCheck className="size-3.5" />
                ) : (
                  <Lock className="size-3.5" />
                )}
                <span className="hidden md:inline">
                  {ownerUnlocked ? "Dueño" : "PIN"}
                </span>
              </Button>
            )}

            <RealTimeClock />

            <Button
              type="button"
              variant="outline"
              size="icon"
              onClick={onToggleTheme}
              aria-label={
                theme === "dark" ? "Cambiar a modo claro" : "Cambiar a modo oscuro"
              }
              title={theme === "dark" ? "Modo claro" : "Modo oscuro"}
              className="size-8"
            >
              {theme === "dark" ? (
                <Sun className="size-3.5" />
              ) : (
                <Moon className="size-3.5" />
              )}
            </Button>

            <Button
              type="button"
              size="sm"
              onClick={onSync}
              disabled={isSyncing}
              className="h-8 gap-1.5 bg-(--editorial) px-3 text-xs font-medium text-(--editorial-foreground) hover:opacity-90"
            >
              <RefreshCw
                className={cn("size-3.5", isSyncing && "animate-spin")}
              />
              <span className="hidden sm:inline">
                {isSyncing ? "Sincronizando…" : "Sincronizar"}
              </span>
            </Button>
          </div>
        </div>

        {/* Fila 2: Filtros integrados + Cuota API usada vs Estimado programado */}
        <div className="flex flex-col gap-2 border-t border-border/70 pt-2 xl:flex-row xl:items-center xl:justify-between">
          <FilterBar
            channels={channels}
            filters={filters}
            onChange={onFiltersChange}
            totalCount={totalCount}
            filteredCount={filteredCount}
          />
          <QuotaBar
            quota={quota}
            scheduledYoutubeUnits={scheduledYoutubeUnits}
          />
        </div>
      </div>
    </header>
  );
}
