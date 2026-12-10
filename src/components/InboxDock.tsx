"use client";

import { useSyncExternalStore } from "react";
import type { ChannelDTO, PublicationDTO } from "@/lib/types";
import { PLATFORM_META, PlatformIcon } from "@/components/calendar-meta";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { cn } from "@/lib/utils";
import { Check, Inbox, PanelRightClose } from "lucide-react";

function subscribeDesktopDock(cb: () => void) {
  const mql = window.matchMedia("(min-width: 1024px)");
  mql.addEventListener("change", cb);
  return () => mql.removeEventListener("change", cb);
}

function getIsDesktopDock(): boolean {
  return window.matchMedia("(min-width: 1024px)").matches;
}

function getIsDesktopDockServer(): boolean {
  return false;
}

export interface InboxDockProps {
  open: boolean;
  items: PublicationDTO[];
  channelMap: Map<string, ChannelDTO>;
  markingId: number | null;
  onClose: () => void;
  onSelect: (pub: PublicationDTO) => void;
  onQuickPublish: (pub: PublicationDTO) => void;
}

function InboxListBody({
  items,
  channelMap,
  markingId,
  onSelect,
  onQuickPublish,
}: Omit<InboxDockProps, "open" | "onClose">) {
  if (items.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border bg-secondary/40 px-4 py-10 text-center">
        <Inbox className="mb-2 size-6 text-muted-foreground/60" />
        <p className="text-xs font-medium text-foreground">
          Bandeja al día
        </p>
        <p className="mt-1 text-[11px] text-muted-foreground">
          No hay borradores en Inbox TikTok ni videos sin hora programada.
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-2.5">
      {items.map((pub) => {
        const ch = channelMap.get(pub.channelSlug);
        const channelColor = ch?.colorHex ?? "#F59E0B";
        const channelName = ch?.name ?? pub.channelSlug;
        const pMeta = PLATFORM_META[pub.platform];
        const isInboxDraft = pub.effectiveStatus === "INBOX_DRAFT";
        const isMarking = markingId === pub.id;

        return (
          <div
            key={pub.id}
            style={{ borderLeftColor: channelColor }}
            className="flex flex-col gap-2 rounded-lg border border-border border-l-[3px] bg-card p-3 transition-colors duration-150 ease-out hover:border-foreground/25"
          >
            <button
              type="button"
              onClick={() => onSelect(pub)}
              className="flex flex-col gap-1.5 text-left"
            >
              <div className="flex items-center justify-between gap-2">
                <span
                  className={cn(
                    "inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-semibold",
                    pMeta.pillClass
                  )}
                >
                  <PlatformIcon platform={pub.platform} className="size-2.5" />
                  <span>{pMeta.short}</span>
                </span>
                <span className="rounded border border-border bg-secondary px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground tabular-nums">
                  {pub.format}
                </span>
              </div>

              <p className="text-xs font-medium leading-snug text-foreground break-words">
                {pub.title}
              </p>

              <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                <span
                  className="size-2 shrink-0 rounded-full"
                  style={{ backgroundColor: channelColor }}
                />
                <span className="truncate font-medium">{channelName}</span>
                <span className="text-muted-foreground/50">·</span>
                <span className="truncate font-mono text-[10px]">
                  {pub.episodeSlug}
                </span>
              </div>
            </button>

            {isInboxDraft && (
              <Button
                type="button"
                size="sm"
                disabled={isMarking}
                onClick={() => onQuickPublish(pub)}
                className="h-10 w-full gap-1.5 bg-(--editorial) text-xs font-semibold text-(--editorial-foreground) hover:opacity-90 lg:h-8"
              >
                <Check className="size-3.5" />
                <span>{isMarking ? "Guardando…" : "✓ Publicado"}</span>
              </Button>
            )}
          </div>
        );
      })}
    </div>
  );
}

export function InboxDock({
  open,
  items,
  channelMap,
  markingId,
  onClose,
  onSelect,
  onQuickPublish,
}: InboxDockProps) {
  const isDesktop = useSyncExternalStore(
    subscribeDesktopDock,
    getIsDesktopDock,
    getIsDesktopDockServer
  );

  return (
    <>
      {/* Desktop (>= lg): panel lateral colapsable */}
      {open && isDesktop && (
        <aside
          aria-label="Dock Inbox TikTok"
          className="hidden w-[310px] shrink-0 flex-col rounded-xl border border-border bg-card shadow-xs lg:flex lg:max-h-[calc(100dvh-165px)]"
        >
          <div className="flex items-center justify-between border-b border-border px-3.5 py-2.5">
            <div className="flex items-center gap-2">
              <Inbox className="size-4 text-amber-600 dark:text-amber-400" />
              <div>
                <h2 className="text-xs font-semibold text-foreground">
                  Inbox TikTok & Sin hora
                </h2>
                <p className="text-[11px] text-muted-foreground tabular-nums">
                  {items.length}{" "}
                  {items.length === 1 ? "pendiente" : "pendientes"} por soltar
                </p>
              </div>
            </div>
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              onClick={onClose}
              aria-label="Colapsar dock de Inbox"
              title="Colapsar dock"
            >
              <PanelRightClose className="size-4" />
            </Button>
          </div>

          <div className="flex-1 overflow-y-auto p-3">
            <InboxListBody
              items={items}
              channelMap={channelMap}
              markingId={markingId}
              onSelect={onSelect}
              onQuickPublish={onQuickPublish}
            />
          </div>
        </aside>
      )}

      {/* Tablet / Móvil (< lg): Sheet cómodo cuando el usuario abre el Dock */}
      {!isDesktop && (
        <Sheet open={open} onOpenChange={(next) => !next && onClose()}>
          <SheetContent
            side="bottom"
            className="max-h-[82dvh] rounded-t-2xl p-0 sm:inset-y-0 sm:right-0 sm:left-auto sm:h-full sm:max-h-none sm:w-[360px] sm:rounded-none"
          >
            <SheetHeader className="border-b border-border px-4 py-3.5">
              <SheetTitle className="flex items-center gap-2 text-sm">
                <Inbox className="size-4 text-amber-600 dark:text-amber-400" />
                Inbox TikTok & Sin hora ({items.length})
              </SheetTitle>
              <SheetDescription className="text-xs">
                Marca en 1 clic cuando publiques el borrador desde el celular.
              </SheetDescription>
            </SheetHeader>
            <div className="flex-1 overflow-y-auto p-4">
              <InboxListBody
                items={items}
                channelMap={channelMap}
                markingId={markingId}
                onSelect={(pub) => {
                  onClose();
                  onSelect(pub);
                }}
                onQuickPublish={onQuickPublish}
              />
            </div>
          </SheetContent>
        </Sheet>
      )}
    </>
  );
}
