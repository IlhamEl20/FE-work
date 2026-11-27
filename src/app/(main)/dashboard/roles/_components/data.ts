import { format } from "date-fns";

import type { Permission, Role } from "@/lib/api/roles";

export type RoleType = "System" | "Custom";

export function roleType(role: Role): RoleType {
  return role.is_system ? "System" : "Custom";
}

export function formatRoleDate(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return value;
  }
  return format(date, "MMM d, yyyy");
}

export function groupPermissions(permissions: Permission[]): Array<{ module: string; items: Permission[] }> {
  const groups = new Map<string, Permission[]>();
  for (const permission of permissions) {
    const current = groups.get(permission.module) ?? [];
    current.push(permission);
    groups.set(permission.module, current);
  }
  return [...groups.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([module, items]) => ({
      module,
      items: items.sort((a, b) => a.key.localeCompare(b.key)),
    }));
}

export function permissionMap(permissions: Permission[]): Map<string, Permission> {
  return new Map(permissions.map((permission) => [permission.key, permission]));
}
