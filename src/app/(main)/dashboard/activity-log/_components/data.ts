import { format } from "date-fns";

export const activityModuleOptions = [
  { value: "all", label: "All modules" },
  { value: "auth", label: "Auth" },
  { value: "users", label: "Users" },
  { value: "rbac", label: "Roles & Permissions" },
  { value: "files", label: "File Manager" },
  { value: "share", label: "Public Share" },
  { value: "whatsapp", label: "WhatsApp" },
  { value: "quizzes", label: "Quizzes" },
  { value: "sessions", label: "Sessions" },
  { value: "media", label: "Media" },
  { value: "security", label: "Security" },
  { value: "http", label: "Other mutations" },
] as const;

export const activityOutcomeOptions = [
  { value: "all", label: "All outcomes" },
  { value: "success", label: "Success" },
  { value: "failure", label: "Failure" },
  { value: "denied", label: "Denied" },
] as const;

export const outcomeMeta: Record<string, { label: string; className: string; dotClassName: string }> = {
  success: {
    label: "Success",
    className: "border-emerald-500/20 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
    dotClassName: "bg-emerald-500",
  },
  failure: {
    label: "Failure",
    className: "border-red-500/20 bg-red-500/10 text-red-700 dark:text-red-300",
    dotClassName: "bg-red-500",
  },
  denied: {
    label: "Denied",
    className: "border-amber-500/20 bg-amber-500/10 text-amber-700 dark:text-amber-300",
    dotClassName: "bg-amber-500",
  },
};

export const severityMeta: Record<string, { label: string; className: string }> = {
  info: { label: "Info", className: "border-zinc-500/20 bg-zinc-500/10 text-zinc-700 dark:text-zinc-300" },
  warning: {
    label: "Warning",
    className: "border-amber-500/20 bg-amber-500/10 text-amber-700 dark:text-amber-300",
  },
  critical: {
    label: "Critical",
    className: "border-red-500/20 bg-red-500/10 text-red-700 dark:text-red-300",
  },
};

export function formatActivityTime(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return value;
  }
  return format(date, "MMM d, yyyy HH:mm:ss");
}

export function formatDurationMS(value: number): string {
  if (!Number.isFinite(value) || value < 0) {
    return "0 ms";
  }
  if (value < 1000) {
    return `${Math.round(value)} ms`;
  }
  return `${(value / 1000).toFixed(2)} s`;
}

export function actorDisplay(entry: { actor_type: string; actor_username?: string; actor_user_id?: string }): string {
  if (entry.actor_username) {
    return entry.actor_username;
  }
  if (entry.actor_type === "public") {
    return "Public";
  }
  return entry.actor_user_id ?? "Unknown";
}
