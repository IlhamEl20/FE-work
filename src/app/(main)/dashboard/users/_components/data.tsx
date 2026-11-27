import { format, formatDistanceToNow } from "date-fns";

import type { User } from "@/lib/api/users";

export type UserStatus = "Active" | "Inactive";

export const statusMeta: Record<UserStatus, { badgeClass: string; dotClass: string }> = {
  Active: {
    badgeClass: "border-emerald-500/20 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
    dotClass: "bg-emerald-500",
  },
  Inactive: {
    badgeClass: "border-border bg-muted/50 text-muted-foreground",
    dotClass: "bg-muted-foreground",
  },
};

export function statusFor(user: User): UserStatus {
  return user.is_active ? "Active" : "Inactive";
}

export function formatUserDate(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return value;
  }
  return format(date, "MMM d, yyyy");
}

export function formatLastLogin(value: string | null): string {
  if (!value) {
    return "Never";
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

export function orderedRoles(user: User): string[] {
  const primary = user.role.trim();
  const rest = user.roles.filter((role) => role !== primary);
  return primary ? [primary, ...rest] : rest;
}
