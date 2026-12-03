import { format, formatDistanceToNow } from "date-fns";

import type { WhatsAppBroadcastStatus, WhatsAppMessageStatus } from "@/lib/api/whatsapp";

export const broadcastStatusMeta: Record<
  WhatsAppBroadcastStatus,
  { label: string; className: string; dotClassName: string }
> = {
  PENDING: {
    label: "Pending",
    className: "border-amber-500/20 bg-amber-500/10 text-amber-700 dark:text-amber-300",
    dotClassName: "bg-amber-500",
  },
  RUNNING: {
    label: "Running",
    className: "border-blue-500/20 bg-blue-500/10 text-blue-700 dark:text-blue-300",
    dotClassName: "bg-blue-500",
  },
  FINISHED: {
    label: "Finished",
    className: "border-emerald-500/20 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
    dotClassName: "bg-emerald-500",
  },
  PARTIAL: {
    label: "Partial",
    className: "border-orange-500/20 bg-orange-500/10 text-orange-700 dark:text-orange-300",
    dotClassName: "bg-orange-500",
  },
  CANCELLED: {
    label: "Cancelled",
    className: "border-zinc-500/20 bg-zinc-500/10 text-zinc-700 dark:text-zinc-300",
    dotClassName: "bg-zinc-500",
  },
};

export const messageStatusMeta: Record<WhatsAppMessageStatus, { label: string; className: string }> = {
  PENDING: { label: "Pending", className: "text-muted-foreground" },
  SENDING: { label: "Sending", className: "text-blue-600 dark:text-blue-400" },
  SENT: { label: "Sent", className: "text-emerald-600 dark:text-emerald-400" },
  FAILED: { label: "Failed", className: "text-destructive" },
  UNKNOWN: { label: "Unknown", className: "text-amber-600 dark:text-amber-400" },
  CANCELLED: { label: "Cancelled", className: "text-muted-foreground" },
};

export function formatDate(value?: string | null): string {
  if (!value) {
    return "-";
  }
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return value;
  }
  return format(date, "MMM d, yyyy HH:mm");
}

export function formatRelative(value?: string | null): string {
  if (!value) {
    return "-";
  }
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return value;
  }
  const age = Date.now() - date.getTime();
  if (age >= 0 && age < 1000 * 60 * 60 * 24 * 7) {
    return formatDistanceToNow(date, { addSuffix: true });
  }
  return format(date, "MMM d, yyyy");
}

export function sampleValue(name: string): string {
  const normalized = name.toLowerCase();
  if (normalized.includes("nama") || normalized.includes("name")) {
    return "Budi";
  }
  if (normalized.includes("kode") || normalized.includes("code")) {
    return "ABC123";
  }
  if (normalized.includes("tanggal") || normalized.includes("date")) {
    return "12 Des 2026";
  }
  if (normalized.includes("periode")) {
    return "Minggu ini";
  }
  if (normalized.includes("total")) {
    return "24";
  }
  return `[${name}]`;
}
