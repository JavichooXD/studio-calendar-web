"use client";

import { useEffect, useState } from "react";
import { Clock } from "lucide-react";

export const LIMA_TZ = "America/Lima";

export interface LimaParts {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  second: number;
  dateKey: string;
}

const partsFormatter = new Intl.DateTimeFormat("en-US", {
  timeZone: LIMA_TZ,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  hourCycle: "h23",
});

const timeFormatter = new Intl.DateTimeFormat("es-PE", {
  timeZone: LIMA_TZ,
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

const timeWithSecondsFormatter = new Intl.DateTimeFormat("es-PE", {
  timeZone: LIMA_TZ,
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  hourCycle: "h23",
});

const dateTimeFormatter = new Intl.DateTimeFormat("es-PE", {
  timeZone: LIMA_TZ,
  day: "2-digit",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

const shortDateFormatter = new Intl.DateTimeFormat("es-PE", {
  timeZone: LIMA_TZ,
  day: "numeric",
  month: "short",
});

const monthYearFormatter = new Intl.DateTimeFormat("es-PE", {
  timeZone: LIMA_TZ,
  month: "long",
  year: "numeric",
});

const fullDayLabelFormatter = new Intl.DateTimeFormat("es-PE", {
  timeZone: LIMA_TZ,
  weekday: "long",
  day: "numeric",
  month: "short",
});

export function getLimaParts(date: Date): LimaParts {
  const parts = partsFormatter.formatToParts(date);
  const map: Record<string, string> = {};
  for (const p of parts) {
    if (p.type !== "literal") map[p.type] = p.value;
  }
  const year = Number(map.year);
  const month = Number(map.month);
  const day = Number(map.day);
  const rawHour = Number(map.hour);
  const hour = rawHour === 24 ? 0 : rawHour;
  const minute = Number(map.minute);
  const second = Number(map.second);
  const dateKey = `${String(year).padStart(4, "0")}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
  return { year, month, day, hour, minute, second, dateKey };
}

export function getLimaDateKey(date: Date): string {
  return getLimaParts(date).dateKey;
}

export function addDaysToDateKey(dateKey: string, deltaDays: number): string {
  const d = new Date(`${dateKey}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + deltaDays);
  return d.toISOString().slice(0, 10);
}

export function getLimaMondayKey(date: Date): string {
  const dateKey = getLimaDateKey(date);
  const d = new Date(`${dateKey}T12:00:00Z`);
  const dow = d.getUTCDay();
  const offsetToMonday = (dow + 6) % 7;
  return addDaysToDateKey(dateKey, -offsetToMonday);
}

export function getLimaWeekDays(mondayKey: string): string[] {
  return Array.from({ length: 7 }, (_, i) => addDaysToDateKey(mondayKey, i));
}

export function dateKeyToLimaRangeStart(dateKey: string): string {
  return new Date(`${dateKey}T00:00:00.000-05:00`).toISOString();
}

export function dateKeyToLimaRangeEnd(dateKey: string): string {
  return new Date(`${dateKey}T23:59:59.999-05:00`).toISOString();
}

export function dateKeyMiddayUtc(dateKey: string): Date {
  return new Date(`${dateKey}T12:00:00-05:00`);
}

export function getLimaMonthGridDays(year: number, month1to12: number): string[] {
  const firstKey = `${String(year).padStart(4, "0")}-${String(month1to12).padStart(2, "0")}-01`;
  const firstMonday = getLimaMondayKey(dateKeyMiddayUtc(firstKey));
  const lastDayDate = new Date(Date.UTC(year, month1to12, 0, 17, 0, 0));
  const lastKey = getLimaDateKey(lastDayDate);
  const lastMonday = getLimaMondayKey(dateKeyMiddayUtc(lastKey));
  const lastSunday = addDaysToDateKey(lastMonday, 6);

  const days: string[] = [];
  let cursor = firstMonday;
  while (cursor <= lastSunday && days.length < 42) {
    days.push(cursor);
    cursor = addDaysToDateKey(cursor, 1);
  }
  return days;
}

export function shiftMonth(
  year: number,
  month1to12: number,
  deltaMonths: number
): { year: number; month: number } {
  const d = new Date(Date.UTC(year, month1to12 - 1 + deltaMonths, 1, 12, 0, 0));
  return { year: d.getUTCFullYear(), month: d.getUTCMonth() + 1 };
}

export function formatLimaTime(iso: string | Date): string {
  const d = typeof iso === "string" ? new Date(iso) : iso;
  if (Number.isNaN(d.getTime())) return "--:--";
  return timeFormatter.format(d);
}

export function formatLimaDateTime(iso: string | null | undefined): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return `${dateTimeFormatter.format(d)} (-05:00)`;
}

export function formatLimaWeekRangeLabel(weekDays: string[]): string {
  if (weekDays.length < 7) return "";
  const first = dateKeyMiddayUtc(weekDays[0]);
  const last = dateKeyMiddayUtc(weekDays[6]);
  const p1 = getLimaParts(first);
  const p2 = getLimaParts(last);
  const startStr = shortDateFormatter.format(first);
  const endStr = shortDateFormatter.format(last);
  if (p1.year !== p2.year) {
    return `${startStr} ${p1.year} – ${endStr} ${p2.year}`;
  }
  return `${startStr} – ${endStr} ${p2.year}`;
}

export function formatLimaMonthLabel(year: number, month1to12: number): string {
  const key = `${String(year).padStart(4, "0")}-${String(month1to12).padStart(2, "0")}-15`;
  const raw = monthYearFormatter.format(dateKeyMiddayUtc(key)).toLowerCase();
  return raw.charAt(0).toUpperCase() + raw.slice(1);
}

export function formatLimaFullDayLabel(dateKey: string): string {
  const raw = fullDayLabelFormatter.format(dateKeyMiddayUtc(dateKey));
  return raw.charAt(0).toUpperCase() + raw.slice(1);
}

export function utcIsoToLimaLocalInput(iso: string | null | undefined): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const p = getLimaParts(d);
  return `${p.dateKey}T${String(p.hour).padStart(2, "0")}:${String(p.minute).padStart(2, "0")}`;
}

export function limaLocalInputToUtcIso(localVal: string): string | null {
  if (!localVal || !localVal.trim()) return null;
  const d = new Date(`${localVal.trim()}:00-05:00`);
  if (Number.isNaN(d.getTime())) return null;
  return d.toISOString();
}

const WEEKDAY_SHORT_ES = ["Dom", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"];

export function getLimaWeekdayShort(dateKey: string): string {
  const d = new Date(`${dateKey}T12:00:00Z`);
  return WEEKDAY_SHORT_ES[d.getUTCDay()] ?? "";
}

export function getLimaDayNumber(dateKey: string): number {
  return Number(dateKey.slice(8, 10));
}

export function RealTimeClock() {
  const [timeText, setTimeText] = useState<string>("--:--:--");

  useEffect(() => {
    const update = () => {
      setTimeText(timeWithSecondsFormatter.format(new Date()));
    };
    update();
    const id = window.setInterval(update, 1000);
    return () => window.clearInterval(id);
  }, []);

  return (
    <div
      className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-border bg-secondary/70 px-2.5 text-xs font-medium text-foreground tabular-nums"
      title="Hora oficial del estudio (America/Lima -05:00)"
    >
      <Clock className="size-3.5 text-(--editorial)" />
      <span className="font-mono tracking-tight">{timeText}</span>
      <span className="hidden text-[11px] font-medium text-muted-foreground xl:inline">
        Lima -05:00
      </span>
    </div>
  );
}
