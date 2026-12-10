"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import type {
  CalendarResponse,
  ChannelDTO,
  PublicationDTO,
  QuotaSnapshotDTO,
  QuotasResponse,
} from "@/lib/types";
import { Header, type CalendarViewMode } from "@/components/Header";
import { EMPTY_FILTERS, type CalendarFilters } from "@/components/FilterBar";
import { WeeklyGrid } from "@/components/WeeklyGrid";
import { MonthGrid } from "@/components/MonthGrid";
import { ListView } from "@/components/ListView";
import { MobileAgendaView } from "@/components/MobileAgendaView";
import { InboxDock } from "@/components/InboxDock";
import { DetailDrawer } from "@/components/DetailDrawer";
import { PinModal } from "@/components/PinModal";
import { estimateScheduledYoutubeUnits } from "@/components/calendar-meta";
import {
  addDaysToDateKey,
  dateKeyToLimaRangeEnd,
  dateKeyToLimaRangeStart,
  formatLimaMonthLabel,
  formatLimaWeekRangeLabel,
  getLimaMondayKey,
  getLimaMonthGridDays,
  getLimaParts,
  getLimaWeekDays,
  shiftMonth,
} from "@/components/RealTimeClock";
import { AlertCircle, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

const SESSION_PIN_KEY = "studio-calendar-pin";

function subscribeTheme(callback: () => void) {
  window.addEventListener("studio-theme-change", callback);
  window.addEventListener("storage", callback);
  return () => {
    window.removeEventListener("studio-theme-change", callback);
    window.removeEventListener("storage", callback);
  };
}

function getThemeSnapshot(): "light" | "dark" {
  try {
    return window.localStorage.getItem("studio-calendar-theme") === "dark"
      ? "dark"
      : "light";
  } catch {
    return "light";
  }
}

function getThemeServerSnapshot(): "light" | "dark" {
  return "light";
}

function subscribeSessionPin(callback: () => void) {
  window.addEventListener("studio-pin-change", callback);
  return () => {
    window.removeEventListener("studio-pin-change", callback);
  };
}

function getSessionPinSnapshot(): string {
  try {
    return window.sessionStorage.getItem(SESSION_PIN_KEY) ?? "";
  } catch {
    return "";
  }
}

function getSessionPinServerSnapshot(): string {
  return "";
}

function writeStoredPin(pin: string): void {
  try {
    if (pin) {
      window.sessionStorage.setItem(SESSION_PIN_KEY, pin);
    } else {
      window.sessionStorage.removeItem(SESSION_PIN_KEY);
    }
    window.dispatchEvent(new Event("studio-pin-change"));
  } catch {
    // ignore
  }
}

function subscribeDesktop(callback: () => void) {
  const mql = window.matchMedia("(min-width: 1024px)");
  mql.addEventListener("change", callback);
  return () => mql.removeEventListener("change", callback);
}

function getIsDesktopSnapshot(): boolean {
  return window.matchMedia("(min-width: 1024px)").matches;
}

function getIsDesktopServerSnapshot(): boolean {
  return false;
}

type PendingProtectedAction =
  | { kind: "mark_published"; pub: PublicationDTO }
  | {
      kind: "save_patch";
      id: number;
      patch: {
        title: string;
        caption: string;
        scheduledAt: string | null;
        notes: string;
      };
    };

export interface StudioCalendarAppProps {
  initialNowIso: string;
}

export function StudioCalendarApp({ initialNowIso }: StudioCalendarAppProps) {
  const initialDate = useMemo(() => new Date(initialNowIso), [initialNowIso]);
  const initialParts = useMemo(() => getLimaParts(initialDate), [initialDate]);

  const [nowMs, setNowMs] = useState<number>(() => initialDate.getTime());
  const [view, setView] = useState<CalendarViewMode>("week");
  const [mondayKey, setMondayKey] = useState<string>(() =>
    getLimaMondayKey(initialDate)
  );
  const [monthCursor, setMonthCursor] = useState<{
    year: number;
    month: number;
  }>(() => ({
    year: initialParts.year,
    month: initialParts.month,
  }));

  const theme = useSyncExternalStore(
    subscribeTheme,
    getThemeSnapshot,
    getThemeServerSnapshot
  );

  const sessionPin = useSyncExternalStore(
    subscribeSessionPin,
    getSessionPinSnapshot,
    getSessionPinServerSnapshot
  );

  const isDesktop = useSyncExternalStore(
    subscribeDesktop,
    getIsDesktopSnapshot,
    getIsDesktopServerSnapshot
  );

  const [filters, setFilters] = useState<CalendarFilters>(EMPTY_FILTERS);
  const [channels, setChannels] = useState<ChannelDTO[]>([]);
  const [rawPublications, setRawPublications] = useState<PublicationDTO[]>([]);
  const [todayQuota, setTodayQuota] = useState<QuotaSnapshotDTO | null>(null);

  const [ownerUnlocked, setOwnerUnlocked] = useState<boolean>(false);
  const [pinRequired, setPinRequired] = useState<boolean>(true);

  const [isInitialLoading, setIsInitialLoading] = useState(true);
  const [isSyncing, setIsSyncing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [markingId, setMarkingId] = useState<number | null>(null);

  const [inboxPref, setInboxPref] = useState<boolean | null>(null);

  const [selectedPubId, setSelectedPubId] = useState<number | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const [pinModalOpen, setPinModalOpen] = useState(false);
  const [pinModalReason, setPinModalReason] = useState<string | undefined>(
    undefined
  );
  const [pinErrorText, setPinErrorText] = useState<string | null>(null);
  const [pinSubmitting, setPinSubmitting] = useState(false);
  const pendingActionRef = useRef<PendingProtectedAction | null>(null);

  const handleToggleTheme = () => {
    const next = theme === "dark" ? "light" : "dark";
    document.documentElement.classList.toggle("dark", next === "dark");
    try {
      window.localStorage.setItem("studio-calendar-theme", next);
    } catch {
      // ignore
    }
    window.dispatchEvent(new Event("studio-theme-change"));
  };

  useEffect(() => {
    const id = window.setInterval(() => {
      setNowMs(Date.now());
    }, 30_000);
    return () => window.clearInterval(id);
  }, []);

  const weekDays = useMemo(() => getLimaWeekDays(mondayKey), [mondayKey]);
  const monthDays = useMemo(
    () => getLimaMonthGridDays(monthCursor.year, monthCursor.month),
    [monthCursor.year, monthCursor.month]
  );

  const activeRange = useMemo(() => {
    if (view === "month" && monthDays.length > 0) {
      return {
        from: dateKeyToLimaRangeStart(monthDays[0]),
        to: dateKeyToLimaRangeEnd(monthDays[monthDays.length - 1]),
      };
    }
    return {
      from: dateKeyToLimaRangeStart(weekDays[0]),
      to: dateKeyToLimaRangeEnd(weekDays[6]),
    };
  }, [view, monthDays, weekDays]);

  const fetchData = useCallback(
    async (opts?: { silent?: boolean; pinOverride?: string }) => {
      try {
        const pinToUse = opts?.pinOverride ?? sessionPin;
        const params = new URLSearchParams({
          from: activeRange.from,
          to: activeRange.to,
        });

        const headers: HeadersInit = {};
        if (pinToUse) {
          headers["x-dashboard-pin"] = pinToUse;
        }

        const [calRes, quotaRes] = await Promise.all([
          fetch(`/api/calendar?${params.toString()}`, {
            cache: "no-store",
            headers,
          }),
          fetch("/api/quotas", { cache: "no-store" }),
        ]);

        if (!calRes.ok) {
          throw new Error(`Error cargando calendario (HTTP ${calRes.status})`);
        }
        const calData = (await calRes.json()) as CalendarResponse;
        setChannels(calData.channels);
        setRawPublications(calData.publications);
        setOwnerUnlocked(Boolean(calData.ownerUnlocked ?? true));
        setPinRequired(Boolean(calData.pinRequired));

        if (quotaRes.ok) {
          const qData = (await quotaRes.json()) as QuotasResponse;
          setTodayQuota(qData.today);
        }

        setErrorMsg(null);
        return calData;
      } catch (err) {
        if (!opts?.silent) {
          setErrorMsg(
            err instanceof Error
              ? err.message
              : "No se pudo cargar Studio Calendar"
          );
        }
        return null;
      } finally {
        setIsInitialLoading(false);
      }
    },
    [activeRange.from, activeRange.to, sessionPin]
  );

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void fetchData();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [fetchData]);

  useEffect(() => {
    const id = window.setInterval(() => {
      void fetchData({ silent: true });
    }, 60_000);
    return () => window.clearInterval(id);
  }, [fetchData]);

  const livePublications = useMemo(() => {
    return rawPublications.map((pub) => {
      if (pub.status === "SCHEDULED" && pub.scheduledAt) {
        const schedMs = new Date(pub.scheduledAt).getTime();
        if (!Number.isNaN(schedMs) && nowMs >= schedMs) {
          return {
            ...pub,
            effectiveStatus: "PUBLISHED" as const,
            autoTransitioned: true,
          };
        }
      }
      return pub;
    });
  }, [rawPublications, nowMs]);

  const filteredPublications = useMemo(() => {
    return livePublications.filter((pub) => {
      if (filters.channel !== "all" && pub.channelSlug !== filters.channel) {
        return false;
      }
      if (filters.platform !== "all" && pub.platform !== filters.platform) {
        return false;
      }
      if (filters.format !== "all" && pub.format !== filters.format) {
        return false;
      }
      if (filters.status !== "all" && pub.effectiveStatus !== filters.status) {
        return false;
      }
      return true;
    });
  }, [livePublications, filters]);

  const inboxItems = useMemo(() => {
    return filteredPublications.filter(
      (pub) =>
        pub.effectiveStatus === "INBOX_DRAFT" ||
        (!pub.scheduledAt && !pub.publishedAt)
    );
  }, [filteredPublications]);

  const effectiveInboxOpen =
    inboxPref !== null
      ? inboxPref
      : !isInitialLoading && isDesktop && inboxItems.length > 0;

  const channelMap = useMemo(() => {
    const map = new Map<string, ChannelDTO>();
    for (const ch of channels) map.set(ch.slug, ch);
    return map;
  }, [channels]);

  const selectedPublication = useMemo(() => {
    if (selectedPubId === null) return null;
    return livePublications.find((p) => p.id === selectedPubId) ?? null;
  }, [livePublications, selectedPubId]);

  const scheduledYoutubeUnits = useMemo(
    () => estimateScheduledYoutubeUnits(filteredPublications),
    [filteredPublications]
  );

  const rangeLabel = useMemo(() => {
    if (view === "month") {
      return formatLimaMonthLabel(monthCursor.year, monthCursor.month);
    }
    return formatLimaWeekRangeLabel(weekDays);
  }, [view, monthCursor.year, monthCursor.month, weekDays]);

  const handlePrev = () => {
    if (view === "month") {
      setMonthCursor((prev) => shiftMonth(prev.year, prev.month, -1));
    } else {
      setMondayKey((prev) => addDaysToDateKey(prev, -7));
    }
  };

  const handleNext = () => {
    if (view === "month") {
      setMonthCursor((prev) => shiftMonth(prev.year, prev.month, 1));
    } else {
      setMondayKey((prev) => addDaysToDateKey(prev, 7));
    }
  };

  const handleToday = () => {
    const now = new Date();
    setNowMs(now.getTime());
    const parts = getLimaParts(now);
    setMondayKey(getLimaMondayKey(now));
    setMonthCursor({ year: parts.year, month: parts.month });
  };

  const handleSync = async () => {
    setIsSyncing(true);
    try {
      const res = await fetch("/api/sync", { method: "POST" });
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }
      const data = (await res.json()) as {
        syncedCount: number;
        checkedYouTube: number;
      };
      await fetchData({ silent: true });
      if (data.syncedCount > 0) {
        toast.success(
          `Sincronizado: ${data.syncedCount} publicaciones actualizadas`
        );
      } else {
        toast.success("Todo sincronizado y al día");
      }
    } catch {
      toast.error("No se pudo sincronizar con las plataformas");
    } finally {
      setIsSyncing(false);
    }
  };

  const requestPinForAction = (
    action: PendingProtectedAction | null,
    reason: string
  ) => {
    pendingActionRef.current = action;
    setPinModalReason(reason);
    setPinErrorText(null);
    setPinModalOpen(true);
  };

  const executePatch = async (
    id: number,
    body: Record<string, unknown>,
    pinToUse: string,
    successMsg: string
  ): Promise<{ ok: boolean; unauthorized?: boolean }> => {
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
    };
    if (pinToUse) {
      headers["x-dashboard-pin"] = pinToUse;
    }

    const res = await fetch(`/api/publications/${id}`, {
      method: "PATCH",
      headers,
      body: JSON.stringify(body),
    });

    if (res.status === 401) {
      writeStoredPin("");
      setOwnerUnlocked(false);
      return { ok: false, unauthorized: true };
    }

    if (!res.ok) {
      const errData = (await res.json().catch(() => ({}))) as {
        error?: string;
      };
      toast.error(errData.error || "No se pudo actualizar la publicación");
      return { ok: false };
    }

    const data = (await res.json()) as { publication: PublicationDTO };
    setRawPublications((prev) =>
      prev.map((p) => (p.id === id ? data.publication : p))
    );
    toast.success(successMsg);
    return { ok: true };
  };

  const performMarkPublished = async (
    pub: PublicationDTO,
    pinOverride?: string
  ): Promise<boolean> => {
    const activePin = pinOverride ?? sessionPin;
    if (pinRequired && !activePin) {
      requestPinForAction(
        { kind: "mark_published", pub },
        `Ingresa el PIN para marcar "${pub.title}" como publicado.`
      );
      return false;
    }

    setMarkingId(pub.id);
    try {
      const result = await executePatch(
        pub.id,
        {
          status: "PUBLISHED",
          publishedAt: new Date().toISOString(),
        },
        activePin,
        "Marcado como publicado"
      );
      if (result.unauthorized) {
        toast.error("PIN inválido o vencido");
        requestPinForAction(
          { kind: "mark_published", pub },
          "El PIN ingresado no coincide. Intenta nuevamente."
        );
        return false;
      }
      return result.ok;
    } finally {
      setMarkingId(null);
    }
  };

  const performSavePatch = async (
    id: number,
    patch: {
      title: string;
      caption: string;
      scheduledAt: string | null;
      notes: string;
    },
    pinOverride?: string
  ): Promise<boolean> => {
    const activePin = pinOverride ?? sessionPin;
    if (pinRequired && !activePin) {
      requestPinForAction(
        { kind: "save_patch", id, patch },
        "Ingresa el PIN para guardar los cambios de esta publicación."
      );
      return false;
    }

    const result = await executePatch(
      id,
      patch,
      activePin,
      "Cambios guardados"
    );
    if (result.unauthorized) {
      toast.error("PIN inválido o vencido");
      requestPinForAction(
        { kind: "save_patch", id, patch },
        "El PIN ingresado no coincide. Intenta nuevamente."
      );
      return false;
    }
    return result.ok;
  };

  const handleSubmitPinModal = async (pin: string) => {
    setPinSubmitting(true);
    setPinErrorText(null);
    try {
      const calData = await fetchData({ silent: true, pinOverride: pin });
      if (!calData) {
        setPinErrorText("No se pudo verificar el PIN contra el servidor.");
        return;
      }

      if (calData.pinRequired && !calData.ownerUnlocked) {
        writeStoredPin("");
        setOwnerUnlocked(false);
        setPinErrorText("PIN incorrecto.");
        toast.error("PIN incorrecto");
        return;
      }

      writeStoredPin(pin);
      setOwnerUnlocked(true);
      setPinModalOpen(false);
      toast.success("Modo Dueño desbloqueado");

      const pending = pendingActionRef.current;
      pendingActionRef.current = null;
      if (pending?.kind === "mark_published") {
        await performMarkPublished(pending.pub, pin);
      } else if (pending?.kind === "save_patch") {
        await performSavePatch(pending.id, pending.patch, pin);
      }
    } finally {
      setPinSubmitting(false);
    }
  };

  const handleOpenPublication = (pub: PublicationDTO) => {
    setSelectedPubId(pub.id);
    setDrawerOpen(true);
  };

  return (
    <div className="flex min-h-dvh flex-col bg-background text-foreground">
      <Header
        view={view}
        onViewChange={(next) => {
          setView(next);
          if (next === "month") {
            const d = new Date(`${weekDays[0]}T12:00:00-05:00`);
            const p = getLimaParts(d);
            setMonthCursor({ year: p.year, month: p.month });
          }
        }}
        rangeLabel={rangeLabel}
        onPrev={handlePrev}
        onToday={handleToday}
        onNext={handleNext}
        quota={todayQuota}
        scheduledYoutubeUnits={scheduledYoutubeUnits}
        isSyncing={isSyncing}
        onSync={() => void handleSync()}
        theme={theme}
        onToggleTheme={handleToggleTheme}
        inboxCount={inboxItems.length}
        inboxOpen={effectiveInboxOpen}
        onToggleInbox={() => setInboxPref(!effectiveInboxOpen)}
        ownerUnlocked={ownerUnlocked}
        pinRequired={pinRequired}
        onOpenPinModal={() =>
          requestPinForAction(
            null,
            ownerUnlocked
              ? "Modo Dueño activo. Puedes ingresar otro PIN si lo necesitas."
              : "Ingresa el PIN del estudio para editar y ver rutas locales."
          )
        }
        channels={channels}
        filters={filters}
        onFiltersChange={setFilters}
        totalCount={livePublications.length}
        filteredCount={filteredPublications.length}
      />

      <main className="mx-auto flex w-full max-w-[1680px] flex-1 flex-col gap-4 px-3 py-4 sm:px-5">
        {errorMsg && (
          <div className="flex items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-800 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-300">
            <div className="flex items-center gap-2">
              <AlertCircle className="size-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
            <Button
              type="button"
              variant="outline"
              size="xs"
              onClick={() => void fetchData()}
            >
              Reintentar
            </Button>
          </div>
        )}

        {isInitialLoading ? (
          <div className="flex flex-1 flex-col items-center justify-center rounded-xl border border-border bg-card py-24 text-center">
            <Loader2 className="mb-3 size-6 animate-spin text-(--editorial)" />
            <p className="text-sm font-medium text-foreground">
              Cargando Studio Calendar…
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              Sincronizando publicaciones y cuotas en horario Lima (-05:00)
            </p>
          </div>
        ) : (
          <div className="flex flex-1 items-start gap-4">
            <div className="flex min-w-0 flex-1 flex-col">
              {view === "week" && (
                <MobileAgendaView
                  weekDays={weekDays}
                  publications={filteredPublications}
                  inboxCount={inboxItems.length}
                  channelMap={channelMap}
                  nowMs={nowMs}
                  markingId={markingId}
                  onSelectPublication={handleOpenPublication}
                  onQuickPublish={(pub) => void performMarkPublished(pub)}
                  onOpenInbox={() => setInboxPref(true)}
                />
              )}

              {view === "week" && (
                <WeeklyGrid
                  weekDays={weekDays}
                  publications={filteredPublications}
                  channelMap={channelMap}
                  nowMs={nowMs}
                  markingId={markingId}
                  onSelectPublication={handleOpenPublication}
                  onQuickPublish={(pub) => void performMarkPublished(pub)}
                />
              )}

              {view === "month" && (
                <>
                  <MonthGrid
                    year={monthCursor.year}
                    month={monthCursor.month}
                    monthDays={monthDays}
                    publications={filteredPublications}
                    channelMap={channelMap}
                    nowMs={nowMs}
                    onSelectPublication={handleOpenPublication}
                  />
                  <div className="md:hidden">
                    <ListView
                      publications={filteredPublications}
                      channelMap={channelMap}
                      nowMs={nowMs}
                      markingId={markingId}
                      onSelectPublication={handleOpenPublication}
                      onQuickPublish={(pub) => void performMarkPublished(pub)}
                    />
                  </div>
                </>
              )}

              {view === "list" && (
                <ListView
                  publications={filteredPublications}
                  channelMap={channelMap}
                  nowMs={nowMs}
                  markingId={markingId}
                  onSelectPublication={handleOpenPublication}
                  onQuickPublish={(pub) => void performMarkPublished(pub)}
                />
              )}
            </div>

            <InboxDock
              open={effectiveInboxOpen}
              items={inboxItems}
              channelMap={channelMap}
              markingId={markingId}
              onClose={() => setInboxPref(false)}
              onSelect={handleOpenPublication}
              onQuickPublish={(pub) => void performMarkPublished(pub)}
            />
          </div>
        )}
      </main>

      <DetailDrawer
        publication={selectedPublication}
        channel={
          selectedPublication
            ? channelMap.get(selectedPublication.channelSlug)
            : undefined
        }
        open={drawerOpen}
        ownerUnlocked={ownerUnlocked}
        onOpenChange={setDrawerOpen}
        onOpenPinModal={() =>
          requestPinForAction(
            null,
            "Ingresa el PIN del estudio para ver la ruta local y editar."
          )
        }
        onSaveChanges={(id, patch) => performSavePatch(id, patch)}
        onMarkTikTokPublished={(pub) => performMarkPublished(pub)}
      />

      <PinModal
        open={pinModalOpen}
        reason={pinModalReason}
        errorText={pinErrorText}
        submitting={pinSubmitting}
        onClose={() => {
          pendingActionRef.current = null;
          setPinModalOpen(false);
        }}
        onSubmitPin={handleSubmitPinModal}
      />
    </div>
  );
}
