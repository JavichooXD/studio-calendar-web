"use client";

import type { Platform, PublicationDTO, PublicationStatus } from "@/lib/types";

export const PLATFORM_META: Record<
  Platform,
  {
    label: string;
    short: string;
    pillClass: string;
    iconClass: string;
  }
> = {
  youtube: {
    label: "YouTube",
    short: "YT",
    pillClass:
      "border-red-200/90 bg-red-50/90 text-red-700 dark:border-red-500/25 dark:bg-red-500/10 dark:text-red-300",
    iconClass: "text-red-600 dark:text-red-400",
  },
  facebook: {
    label: "Facebook",
    short: "FB",
    pillClass:
      "border-sky-200/90 bg-sky-50/90 text-sky-700 dark:border-sky-500/25 dark:bg-sky-500/10 dark:text-sky-300",
    iconClass: "text-sky-600 dark:text-sky-400",
  },
  instagram: {
    label: "Instagram",
    short: "IG",
    pillClass:
      "border-rose-200/90 bg-rose-50/90 text-rose-700 dark:border-rose-500/25 dark:bg-rose-500/10 dark:text-rose-300",
    iconClass: "text-rose-600 dark:text-rose-400",
  },
  tiktok: {
    label: "TikTok",
    short: "TikTok",
    pillClass:
      "border-zinc-300/90 bg-zinc-100 text-zinc-800 dark:border-zinc-600/40 dark:bg-zinc-800 dark:text-zinc-200",
    iconClass: "text-zinc-900 dark:text-zinc-100",
  },
};

export function PlatformIcon({
  platform,
  className = "size-3.5",
}: {
  platform: Platform;
  className?: string;
}) {
  switch (platform) {
    case "youtube":
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
          <path d="M23.5 6.2a3 3 0 0 0-2.1-2.1C19.5 3.5 12 3.5 12 3.5s-7.5 0-9.4.6A3 3 0 0 0 .5 6.2 31.2 31.2 0 0 0 0 12a31.2 31.2 0 0 0 .5 5.8 3 3 0 0 0 2.1 2.1c1.9.6 9.4.6 9.4.6s7.5 0 9.4-.6a3 3 0 0 0 2.1-2.1A31.2 31.2 0 0 0 24 12a31.2 31.2 0 0 0-.5-5.8ZM9.6 15.6V8.4l6.3 3.6-6.3 3.6Z" />
        </svg>
      );
    case "facebook":
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
          <path d="M24 12.07C24 5.4 18.63 0 12 0S0 5.4 0 12.07c0 6.02 4.39 11.01 10.13 11.93v-8.44H7.08v-3.49h3.05V9.41c0-3.02 1.79-4.69 4.53-4.69 1.31 0 2.68.24 2.68.24v2.97h-1.51c-1.49 0-1.95.93-1.95 1.88v2.26h3.33l-.53 3.49h-2.8V24C19.61 23.08 24 18.09 24 12.07Z" />
        </svg>
      );
    case "instagram":
      return (
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.1"
          className={className}
          aria-hidden="true"
        >
          <rect x="2.5" y="2.5" width="19" height="19" rx="5.5" />
          <circle cx="12" cy="12" r="4.2" />
          <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
        </svg>
      );
    case "tiktok":
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
          <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64 2.93 2.93 0 0 1 .88.13V9.4a6.84 6.84 0 0 0-1-.05A6.33 6.33 0 0 0 5 20.1a6.34 6.34 0 0 0 10.86-4.43v-7a8.16 8.16 0 0 0 4.77 1.52v-3.4a4.85 4.85 0 0 1-1.04-.1Z" />
        </svg>
      );
  }
}

export function getStatusBadgeInfo(
  effectiveStatus: PublicationStatus,
  autoTransitioned: boolean
): {
  label: string;
  dotClass: string;
  badgeClass: string;
} {
  if (effectiveStatus === "PUBLISHED" && autoTransitioned) {
    return {
      label: "Publicado (auto)",
      dotClass: "bg-emerald-500",
      badgeClass:
        "border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-300",
    };
  }
  switch (effectiveStatus) {
    case "PUBLISHED":
      return {
        label: "Publicado",
        dotClass: "bg-teal-600 dark:bg-teal-400",
        badgeClass:
          "border-teal-200 bg-teal-50 text-teal-800 dark:border-teal-500/30 dark:bg-teal-500/15 dark:text-teal-300",
      };
    case "SCHEDULED":
      return {
        label: "Programado",
        dotClass: "bg-sky-600 dark:bg-sky-400",
        badgeClass:
          "border-sky-200 bg-sky-50 text-sky-800 dark:border-sky-500/30 dark:bg-sky-500/15 dark:text-sky-300",
      };
    case "INBOX_DRAFT":
      return {
        label: "Inbox TikTok",
        dotClass: "bg-amber-500",
        badgeClass:
          "border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-500/30 dark:bg-amber-500/15 dark:text-amber-300",
      };
    case "FAILED":
      return {
        label: "Error",
        dotClass: "bg-red-500",
        badgeClass:
          "border-red-200 bg-red-50 text-red-800 dark:border-red-500/30 dark:bg-red-500/15 dark:text-red-300",
      };
    case "RENDERED":
      return {
        label: "Renderizado",
        dotClass: "bg-zinc-500",
        badgeClass:
          "border-zinc-200 bg-zinc-100 text-zinc-700 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300",
      };
    case "PLANNED":
    default:
      return {
        label: "Planificado",
        dotClass: "bg-stone-400",
        badgeClass:
          "border-stone-200 bg-stone-100 text-stone-700 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300",
      };
  }
}

export function estimateYoutubeQuotaUnits(publications: PublicationDTO[]): number {
  return publications.reduce((acc, pub) => {
    if (pub.platform !== "youtube") return acc;
    if (pub.effectiveStatus === "PLANNED" || pub.effectiveStatus === "FAILED") {
      return acc;
    }
    return acc + 1600;
  }, 0);
}

export function estimateScheduledYoutubeUnits(publications: PublicationDTO[]): number {
  return publications.reduce((acc, pub) => {
    if (pub.platform !== "youtube") return acc;
    if (pub.effectiveStatus !== "SCHEDULED") return acc;
    return acc + 1600;
  }, 0);
}
