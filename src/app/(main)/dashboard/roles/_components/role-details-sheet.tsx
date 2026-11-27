"use client";

import { useMemo } from "react";

import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import type { Permission, Role } from "@/lib/api/roles";

import { formatRoleDate, groupPermissions, permissionMap, roleType } from "./data";

interface RoleDetailsSheetProps {
  role: Role | null;
  permissions: Permission[];
  onOpenChange: (open: boolean) => void;
}

export function RoleDetailsSheet({ role, permissions, onOpenChange }: RoleDetailsSheetProps) {
  const details = useMemo(() => {
    if (!role) {
      return [];
    }
    const catalog = permissionMap(permissions);
    const rolePermissions = role.permissions.map(
      (key) => catalog.get(key) ?? { key, module: key.split(".")[0] ?? "other", description: "" },
    );
    return groupPermissions(rolePermissions);
  }, [role, permissions]);

  return (
    <Sheet open={Boolean(role)} onOpenChange={onOpenChange}>
      <SheetContent className="w-full sm:max-w-md">
        <SheetHeader>
          <SheetTitle>Role details</SheetTitle>
          <SheetDescription>Role information and the permissions it grants.</SheetDescription>
        </SheetHeader>

        {role && (
          <ScrollArea className="h-[calc(100dvh-8rem)] px-4 pb-6">
            <div className="flex flex-col gap-6">
              <div className="flex flex-col gap-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-lg font-medium capitalize">{role.name}</h2>
                  <Badge variant="outline">{roleType(role)}</Badge>
                  {role.name === "superadmin" && <Badge>Full access</Badge>}
                </div>
                <p className="text-muted-foreground text-sm">{role.description || "No description."}</p>
              </div>

              <div className="grid gap-3 text-sm">
                <div className="flex items-center justify-between gap-4">
                  <span className="text-muted-foreground">Created</span>
                  <span>{formatRoleDate(role.created_at)}</span>
                </div>
                <div className="flex items-center justify-between gap-4">
                  <span className="text-muted-foreground">Updated</span>
                  <span>{formatRoleDate(role.updated_at)}</span>
                </div>
                <div className="flex items-center justify-between gap-4">
                  <span className="text-muted-foreground">Permissions</span>
                  <span>{role.permissions.length}</span>
                </div>
              </div>

              <div className="flex flex-col gap-3">
                <h3 className="text-sm font-medium">Assigned permissions</h3>
                {details.length === 0 ? (
                  <p className="text-muted-foreground text-sm">No permissions assigned.</p>
                ) : (
                  details.map((group) => (
                    <div key={group.module} className="flex flex-col gap-1.5">
                      <p className="text-muted-foreground text-xs font-medium uppercase">{group.module}</p>
                      <div className="flex flex-col gap-1.5">
                        {group.items.map((permission) => (
                          <div key={permission.key} className="flex flex-col gap-0.5">
                            <span className="font-mono text-xs">{permission.key}</span>
                            {permission.description && (
                              <span className="text-muted-foreground text-xs">{permission.description}</span>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </ScrollArea>
        )}
      </SheetContent>
    </Sheet>
  );
}
