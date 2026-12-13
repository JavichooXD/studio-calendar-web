"use client";

import { useState, useSyncExternalStore } from "react";
import type { ChannelDTO, PublicationDTO } from "@/lib/types";
import {
  getStatusBadgeInfo,
  PLATFORM_META,
  PlatformIcon,
} from "@/components/calendar-meta";
import {
  formatLimaDateTime,
  limaLocalInputToUtcIso,
  utcIsoToLimaLocalInput,
} from "@/components/RealTimeClock";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  FolderOpen,
  Lock,
  Mic,
  Save,
} from "lucide-react";

function subscribeMobile(cb: () => void) {
  const mql = window.matchMedia("(max-width: 767px)");
  mql.addEventListener("change", cb);
  return () => mql.removeEventListener("change", cb);
}

function getIsMobile(): boolean {
  return window.matchMedia("(max-width: 767px)").matches;
}

function getIsMobileServer(): boolean {
  return false;
}

export interface DetailDrawerProps {
  publication: PublicationDTO | null;
  channel?: ChannelDTO;
  open: boolean;
  ownerUnlocked: boolean;
  onOpenChange: (open: boolean) => void;
  onOpenPinModal: () => void;
  onSaveChanges: (
    id: number,
    patch: {
      title: string;
      caption: string;
      scheduledAt: string | null;
      notes: string;
    }
  ) => Promise<boolean>;
  onMarkTikTokPublished: (pub: PublicationDTO) => Promise<boolean>;
}

function DetailDrawerBody({
  publication,
  channel,
  ownerUnlocked,
  onOpenPinModal,
  onSaveChanges,
  onMarkTikTokPublished,
}: {
  publication: PublicationDTO;
  channel?: ChannelDTO;
  ownerUnlocked: boolean;
  onOpenPinModal: () => void;
  onSaveChanges: DetailDrawerProps["onSaveChanges"];
  onMarkTikTokPublished: DetailDrawerProps["onMarkTikTokPublished"];
}) {
  const [title, setTitle] = useState(publication.title);
  const [caption, setCaption] = useState(publication.caption ?? "");
  const [scheduledLocal, setScheduledLocal] = useState(() =>
    utcIsoToLimaLocalInput(publication.scheduledAt)
  );
  const [notes, setNotes] = useState(publication.episode?.notes ?? "");
  const [saving, setSaving] = useState(false);
  const [markingPublished, setMarkingPublished] = useState(false);
  const [copiedField, setCopiedField] = useState<"caption" | "path" | null>(
    null
  );

  const platformMeta = PLATFORM_META[publication.platform];
  const statusInfo = getStatusBadgeInfo(
    publication.effectiveStatus,
    publication.autoTransitioned
  );
  const isInboxDraft = publication.effectiveStatus === "INBOX_DRAFT";
  const canMarkTikTok =
    publication.platform === "tiktok" &&
    publication.effectiveStatus !== "PUBLISHED";
  const localPath = ownerUnlocked
    ? publication.episode?.localPath ?? ""
    : "";

  const handleCopy = async (text: string, field: "caption" | "path") => {
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedField(field);
      toast.success(
        field === "caption"
          ? "Copy copiado al portapapeles"
          : "Ruta local copiada"
      );
      window.setTimeout(() => setCopiedField(null), 1800);
    } catch {
      toast.error("No se pudo copiar al portapapeles");
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const nextScheduledAt = scheduledLocal
        ? limaLocalInputToUtcIso(scheduledLocal)
        : null;
      await onSaveChanges(publication.id, {
        title: title.trim() || publication.title,
        caption,
        scheduledAt: nextScheduledAt,
        notes,
      });
    } finally {
      setSaving(false);
    }
  };

  const handleMarkTikTok = async () => {
    setMarkingPublished(true);
    try {
      await onMarkTikTokPublished(publication);
    } finally {
      setMarkingPublished(false);
    }
  };

  return (
    <>
      <SheetHeader className="border-b border-border bg-secondary/45 px-5 py-4">
        <div className="flex flex-wrap items-center gap-2 pr-8">
          <span
            className={cn(
              "inline-flex items-center gap-1 rounded px-2 py-0.5 text-[11px] font-semibold",
              platformMeta.pillClass
            )}
          >
            <PlatformIcon platform={publication.platform} className="size-3" />
            {platformMeta.label}
          </span>

          <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-2 py-0.5 text-[11px] font-medium text-foreground">
            <span
              className="size-2 rounded-full"
              style={{ backgroundColor: channel?.colorHex ?? "#0F766E" }}
            />
            {channel?.name ?? publication.channelSlug}
          </span>

          <span className="rounded border border-border bg-card px-1.5 py-0.5 font-mono text-[11px] font-medium text-muted-foreground tabular-nums">
            {publication.format}
          </span>

          <span
            className={cn(
              "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-medium",
              statusInfo.badgeClass
            )}
          >
            <span className={cn("size-1.5 rounded-full", statusInfo.dotClass)} />
            {statusInfo.label}
          </span>
        </div>

        <SheetTitle className="pt-2 text-base font-semibold leading-snug text-foreground">
          {publication.title}
        </SheetTitle>
        <SheetDescription className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
          <span className="font-mono text-[11px]">
            {publication.episodeSlug}
          </span>
          {publication.episode?.voiceEngine && (
            <span className="inline-flex items-center gap-1 text-muted-foreground">
              <span>·</span>
              <Mic className="size-3" />
              {publication.episode.voiceEngine}
            </span>
          )}
        </SheetDescription>
      </SheetHeader>

      <div className="flex-1 space-y-5 overflow-y-auto px-5 py-4">
        {canMarkTikTok && (
          <div className="rounded-xl border border-amber-300/80 bg-amber-50/80 p-3.5 dark:border-amber-500/30 dark:bg-amber-500/10">
            <p className="text-xs font-semibold text-amber-900 dark:text-amber-200">
              {isInboxDraft
                ? "Borrador en Inbox de TikTok"
                : "TikTok programado (subida manual)"}
            </p>
            <p className="mt-0.5 text-[11px] text-amber-800/85 dark:text-amber-200/80">
              {isInboxDraft
                ? "Cuando lo publiques desde el celular, márcalo como publicado aquí."
                : "Cuando lo subas a TikTok a la hora indicada, márcalo como publicado aquí."}
            </p>
            <Button
              type="button"
              onClick={handleMarkTikTok}
              disabled={markingPublished}
              className="mt-3 h-10 w-full gap-1.5 bg-(--editorial) text-xs font-semibold text-(--editorial-foreground) hover:opacity-90"
            >
              <CheckCircle2 className="size-4" />
              {markingPublished
                ? "Marcando…"
                : "Marcar TikTok como publicado"}
            </Button>
          </div>
        )}

        {publication.effectiveStatus === "FAILED" &&
          publication.errorMessage && (
            <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-800 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-300">
              <AlertTriangle className="mt-0.5 size-4 shrink-0" />
              <div>
                <p className="font-semibold">Error en plataforma</p>
                <p className="mt-0.5">{publication.errorMessage}</p>
              </div>
            </div>
          )}

        {publication.permalink && (
          <div className="flex items-center justify-between gap-3 rounded-lg border border-border bg-secondary/45 px-3 py-2.5">
            <div className="min-w-0">
              <p className="text-[11px] font-medium text-muted-foreground">
                Enlace en {platformMeta.label}
              </p>
              <a
                href={publication.permalink}
                target="_blank"
                rel="noreferrer"
                className="block truncate text-xs font-medium text-(--editorial) hover:underline"
              >
                {publication.permalink}
              </a>
            </div>
            <a
              href={publication.permalink}
              target="_blank"
              rel="noreferrer"
              className="inline-flex h-9 shrink-0 items-center gap-1 rounded-md border border-border bg-card px-2.5 text-xs font-medium text-foreground transition-colors hover:bg-secondary"
            >
              <span>Abrir</span>
              <ExternalLink className="size-3" />
            </a>
          </div>
        )}

        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              Copy / Descripción y Hashtags
            </span>
            {caption && (
              <Button
                type="button"
                variant="ghost"
                size="xs"
                onClick={() => handleCopy(caption, "caption")}
                className="h-7 gap-1 px-2 text-[11px]"
              >
                {copiedField === "caption" ? (
                  <>
                    <Check className="size-3 text-teal-600" />
                    Copiado
                  </>
                ) : (
                  <>
                    <Copy className="size-3" />
                    Copiar copy
                  </>
                )}
              </Button>
            )}
          </div>
          <div className="rounded-lg border border-border bg-secondary/35 p-3 text-xs leading-relaxed whitespace-pre-wrap text-foreground">
            {caption || (
              <span className="text-muted-foreground italic">
                Sin descripción registrada.
              </span>
            )}
          </div>
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              <FolderOpen className="size-3.5" />
              Ruta local (.mp4)
            </span>
            {ownerUnlocked && localPath && (
              <Button
                type="button"
                variant="ghost"
                size="xs"
                onClick={() => handleCopy(localPath, "path")}
                className="h-7 gap-1 px-2 text-[11px]"
              >
                {copiedField === "path" ? (
                  <>
                    <Check className="size-3 text-teal-600" />
                    Copiada
                  </>
                ) : (
                  <>
                    <Copy className="size-3" />
                    Copiar ruta
                  </>
                )}
              </Button>
            )}
          </div>

          {ownerUnlocked ? (
            <div className="rounded-lg border border-border bg-secondary/35 px-3 py-2 font-mono text-[11px] text-foreground break-all">
              {localPath || "No registrada"}
            </div>
          ) : (
            <div className="flex items-center justify-between gap-2 rounded-lg border border-dashed border-border bg-secondary/35 px-3 py-2.5">
              <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                <Lock className="size-3.5 shrink-0" />
                Ruta local oculta en modo público
              </span>
              <Button
                type="button"
                variant="outline"
                size="xs"
                onClick={onOpenPinModal}
                className="h-7 px-2.5 text-[11px]"
              >
                Desbloquear
              </Button>
            </div>
          )}
        </div>

        <div className="space-y-2">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
            Historial de tiempos (Lima -05:00)
          </span>
          <dl className="grid grid-cols-1 gap-1.5 rounded-lg border border-border bg-secondary/35 p-3 text-xs tabular-nums">
            <div className="flex items-center justify-between gap-2">
              <dt className="text-muted-foreground">Programado</dt>
              <dd className="font-mono text-[11px] font-medium text-foreground">
                {formatLimaDateTime(publication.scheduledAt)}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-2">
              <dt className="text-muted-foreground">Publicado</dt>
              <dd className="font-mono text-[11px] font-medium text-foreground">
                {formatLimaDateTime(
                  publication.publishedAt ??
                    (publication.autoTransitioned
                      ? publication.scheduledAt
                      : null)
                )}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-2">
              <dt className="text-muted-foreground">Verificado API</dt>
              <dd className="font-mono text-[11px] font-medium text-foreground">
                {formatLimaDateTime(publication.verifiedAt)}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-2">
              <dt className="text-muted-foreground">Actualización</dt>
              <dd className="font-mono text-[11px] text-muted-foreground">
                {formatLimaDateTime(publication.updatedAt)}
              </dd>
            </div>
          </dl>
        </div>

        <form
          onSubmit={handleSave}
          className="space-y-3 border-t border-border pt-4"
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              Editar publicación
            </span>
            {!ownerUnlocked && (
              <span className="text-[11px] text-muted-foreground">
                Pedirá PIN al guardar
              </span>
            )}
          </div>

          <div className="space-y-1">
            <label className="text-[11px] font-medium text-muted-foreground">
              Título
            </label>
            <Input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Título de la publicación"
              className="h-9 text-xs"
            />
          </div>

          <div className="space-y-1">
            <label className="text-[11px] font-medium text-muted-foreground">
              Programar / Reprogramar (Lima -05:00)
            </label>
            <Input
              type="datetime-local"
              value={scheduledLocal}
              onChange={(e) => setScheduledLocal(e.target.value)}
              className="h-9 font-mono text-xs"
            />
          </div>

          <div className="space-y-1">
            <label className="text-[11px] font-medium text-muted-foreground">
              Copy / Caption
            </label>
            <textarea
              rows={3}
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              className="w-full rounded-lg border border-input bg-transparent px-2.5 py-2 text-xs text-foreground outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
              placeholder="Descripción o hashtags…"
            />
          </div>

          <div className="space-y-1">
            <label className="text-[11px] font-medium text-muted-foreground">
              Notas internas del episodio
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full rounded-lg border border-input bg-transparent px-2.5 py-2 text-xs text-foreground outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
              placeholder="Notas editoriales…"
            />
          </div>

          <Button
            type="submit"
            disabled={saving}
            className="h-10 w-full gap-1.5 bg-primary text-xs font-medium text-primary-foreground hover:opacity-90"
          >
            <Save className="size-3.5" />
            {saving ? "Guardando…" : "Guardar cambios"}
          </Button>
        </form>
      </div>
    </>
  );
}

export function DetailDrawer({
  publication,
  channel,
  open,
  ownerUnlocked,
  onOpenChange,
  onOpenPinModal,
  onSaveChanges,
  onMarkTikTokPublished,
}: DetailDrawerProps) {
  const isMobile = useSyncExternalStore(
    subscribeMobile,
    getIsMobile,
    getIsMobileServer
  );

  if (!publication) return null;

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side={isMobile ? "bottom" : "right"}
        className={cn(
          "flex flex-col gap-0 p-0",
          isMobile
            ? "max-h-[88dvh] rounded-t-2xl"
            : "w-full sm:max-w-[460px]"
        )}
      >
        <DetailDrawerBody
          key={`${publication.id}-${publication.updatedAt}`}
          publication={publication}
          channel={channel}
          ownerUnlocked={ownerUnlocked}
          onOpenPinModal={onOpenPinModal}
          onSaveChanges={onSaveChanges}
          onMarkTikTokPublished={onMarkTikTokPublished}
        />
      </SheetContent>
    </Sheet>
  );
}
