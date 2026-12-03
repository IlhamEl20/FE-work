"use client";

import { useMemo } from "react";

import { useAuth } from "@/components/auth/auth-provider";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { getInitials } from "@/lib/utils";

import { formatLastLogin, formatUserDate } from "../../users/_components/data";
import { MFACard } from "./mfa-card";

export function Account() {
  const { user } = useAuth();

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

  if (!user) {
    return null;
  }

  const roles = user.role ? [user.role, ...user.roles.filter((role) => role !== user.role)] : user.roles;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <h1 className="text-3xl leading-none tracking-tight">Profile</h1>
        <p className="text-muted-foreground text-sm">Your account information and effective permissions.</p>
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center gap-3">
            <Avatar size="lg" className="font-medium">
              <AvatarFallback>{getInitials(user.username)}</AvatarFallback>
            </Avatar>
            <div className="min-w-0">
              <CardTitle className="truncate capitalize">{user.username}</CardTitle>
              <CardDescription className="truncate">{user.email}</CardDescription>
            </div>
            <Badge variant={user.is_active ? "default" : "secondary"} className="ml-auto">
              {user.is_active ? "Active" : "Inactive"}
            </Badge>
          </div>
        </CardHeader>
        <CardContent className="flex flex-col gap-6">
          <div className="grid gap-3 text-sm sm:grid-cols-2">
            <div className="flex items-center justify-between gap-4">
              <span className="text-muted-foreground">Username</span>
              <span className="font-medium capitalize">{user.username}</span>
            </div>
            <div className="flex items-center justify-between gap-4">
              <span className="text-muted-foreground">Email</span>
              <span className="truncate">{user.email}</span>
            </div>
            <div className="flex items-center justify-between gap-4">
              <span className="text-muted-foreground">Last login</span>
              <span>{formatLastLogin(user.last_login_at ?? null)}</span>
            </div>
            <div className="flex items-center justify-between gap-4">
              <span className="text-muted-foreground">Created</span>
              <span>{user.created_at ? formatUserDate(user.created_at) : "Unknown"}</span>
            </div>
            <div className="flex items-center justify-between gap-4">
              <span className="text-muted-foreground">Updated</span>
              <span>{user.updated_at ? formatUserDate(user.updated_at) : "Unknown"}</span>
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <h2 className="text-sm font-medium">Roles</h2>
            <div className="flex flex-wrap gap-1.5">
              {roles.map((role, index) => (
                <Badge key={role} variant={index === 0 ? "default" : "outline"} className="capitalize">
                  {role}
                </Badge>
              ))}
              {user.roles.length === 0 && <span className="text-muted-foreground text-sm">No roles</span>}
            </div>
          </div>

          <div className="flex flex-col gap-3">
            <h2 className="text-sm font-medium">Effective permissions</h2>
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
        </CardContent>
      </Card>
      <MFACard />
    </div>
  );
}
