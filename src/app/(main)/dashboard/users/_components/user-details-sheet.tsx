"use client";

import { useMemo } from "react";

import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import type { User } from "@/lib/api/users";
import { getInitials } from "@/lib/utils";

import { formatLastLogin, formatUserDate, orderedRoles, statusFor, statusMeta } from "./data";

interface UserDetailsSheetProps {
  user: User | null;
  onOpenChange: (open: boolean) => void;
}

export function UserDetailsSheet({ user, onOpenChange }: UserDetailsSheetProps) {
  const permissionGroups = useMemo(() => {
    if (!user) {
      return [];
    }
    const groups = new Map<string, string[]>();
    for (const permission of user.permissions) {
      const moduleName = permission.split(".")[0] ?? "other";
      const current = groups.get(moduleName) ?? [];
      current.push(permission);
      groups.set(moduleName, current);
    }
    return [...groups.entries()].sort(([a], [b]) => a.localeCompare(b));
  }, [user]);

  return (
    <Sheet open={Boolean(user)} onOpenChange={onOpenChange}>
      <SheetContent className="w-full sm:max-w-md">
        <SheetHeader>
          <SheetTitle>User details</SheetTitle>
          <SheetDescription>Account information, roles, and effective permissions.</SheetDescription>
        </SheetHeader>

        {user && (
          <ScrollArea className="h-[calc(100dvh-8rem)] px-4 pb-6">
            <div className="flex flex-col gap-6">
              <div className="flex items-center gap-3">
                <Avatar size="lg" className="font-medium">
                  <AvatarFallback>{getInitials(user.username)}</AvatarFallback>
                </Avatar>
                <div className="min-w-0">
                  <p className="truncate font-medium">{user.username}</p>
                  <p className="text-muted-foreground truncate text-sm">{user.email}</p>
                </div>
              </div>

              <div className="grid gap-3 text-sm">
                <div className="flex items-center justify-between gap-4">
                  <span className="text-muted-foreground">Status</span>
                  <Badge className={`gap-1.5 border ${statusMeta[statusFor(user)].badgeClass}`} variant="outline">
                    <span className={`size-1.5 rounded-full ${statusMeta[statusFor(user)].dotClass}`} />
                    {statusFor(user)}
                  </Badge>
                </div>
                <div className="flex items-center justify-between gap-4">
                  <span className="text-muted-foreground">Last login</span>
                  <span>{formatLastLogin(user.last_login_at)}</span>
                </div>
                <div className="flex items-center justify-between gap-4">
                  <span className="text-muted-foreground">Created</span>
                  <span>{formatUserDate(user.created_at)}</span>
                </div>
                <div className="flex items-center justify-between gap-4">
                  <span className="text-muted-foreground">Updated</span>
                  <span>{formatUserDate(user.updated_at)}</span>
                </div>
              </div>

              <div className="flex flex-col gap-2">
                <h3 className="text-sm font-medium">Roles</h3>
                <div className="flex flex-wrap gap-1.5">
                  {orderedRoles(user).map((role, index) => (
                    <Badge key={role} variant={index === 0 ? "default" : "outline"} className="capitalize">
                      {role}
                    </Badge>
                  ))}
                  {user.roles.length === 0 && <span className="text-muted-foreground text-sm">No roles</span>}
                </div>
              </div>

              <div className="flex flex-col gap-3">
                <h3 className="text-sm font-medium">Effective permissions</h3>
                {permissionGroups.length === 0 ? (
                  <p className="text-muted-foreground text-sm">No permissions</p>
                ) : (
                  permissionGroups.map(([moduleName, permissions]) => (
                    <div key={moduleName} className="flex flex-col gap-1.5">
                      <p className="text-muted-foreground text-xs font-medium uppercase">{moduleName}</p>
                      <div className="flex flex-wrap gap-1.5">
                        {permissions.map((permission) => (
                          <Badge key={permission} variant="outline" className="font-mono text-[11px]">
                            {permission}
                          </Badge>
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
