"use client";

import { useCallback, useEffect, useMemo, useState } from "react";

import { type PaginationState, type SortingState, useTable } from "@tanstack/react-table";
import { CircleAlert, Plus, Search } from "lucide-react";
import { toast } from "sonner";

import { useAuth } from "@/components/auth/auth-provider";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group";
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import { ApiError } from "@/lib/api/client";
import type { Role } from "@/lib/api/roles";
import { listAssignableRoles, listUsers, resetUserMFA, revokeUserSessions, type User } from "@/lib/api/users";
import { dataTableFeatures } from "@/lib/data-table-features";

import { ResetPasswordDialog } from "./reset-password-dialog";
import { UserDetailsSheet } from "./user-details-sheet";
import { UserFormDialog } from "./user-form-dialog";
import { createUsersColumns } from "./users-columns";
import { UsersTable } from "./users-table";

type FormDialogState = { mode: "create" | "edit"; user: User | null } | null;

export function Users() {
  const { hasPermission, hasRole } = useAuth();
  const canManage = hasPermission("users.manage");
  const canResetMFA = hasRole("superadmin");

  const [users, setUsers] = useState<User[]>([]);
  const [assignableRoles, setAssignableRoles] = useState<Role[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [roleError, setRoleError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [sorting, setSorting] = useState<SortingState>([{ id: "created_at", desc: true }]);
  const [pagination, setPagination] = useState<PaginationState>({ pageIndex: 0, pageSize: 10 });
  const [formDialog, setFormDialog] = useState<FormDialogState>(null);
  const [resetTarget, setResetTarget] = useState<User | null>(null);
  const [detailsTarget, setDetailsTarget] = useState<User | null>(null);
  const [revokeTarget, setRevokeTarget] = useState<User | null>(null);
  const [isRevoking, setIsRevoking] = useState(false);
  const [resetMFATarget, setResetMFATarget] = useState<User | null>(null);
  const [isResettingMFA, setIsResettingMFA] = useState(false);

  const refresh = useCallback(() => {
    setReloadKey((value) => value + 1);
  }, []);

  const loadUsers = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    setRoleError(null);
    try {
      const usersResult = await listUsers();
      setUsers(usersResult);
      if (canManage) {
        try {
          setAssignableRoles(await listAssignableRoles());
        } catch (cause) {
          setAssignableRoles([]);
          setRoleError(cause instanceof ApiError ? cause.message : "Unable to load assignable roles.");
        }
      } else {
        setAssignableRoles([]);
      }
    } catch (cause) {
      setError(cause instanceof ApiError ? cause.message : "Unable to load users.");
    } finally {
      setIsLoading(false);
    }
  }, [canManage]);

  useEffect(() => {
    // Read the counter so the effect reruns after a mutation.
    void reloadKey;
    void loadUsers();
  }, [loadUsers, reloadKey]);

  const roleOptions = useMemo(() => {
    const names = new Set<string>();
    for (const user of users) {
      for (const role of user.roles) {
        names.add(role);
      }
    }
    for (const role of assignableRoles) {
      names.add(role.name);
    }
    return [...names].sort((a, b) => a.localeCompare(b));
  }, [users, assignableRoles]);

  const filteredUsers = useMemo(() => {
    const term = search.trim().toLowerCase();
    return users.filter((user) => {
      const matchesSearch =
        !term || user.username.toLowerCase().includes(term) || user.email.toLowerCase().includes(term);
      const matchesRole = roleFilter === "all" || user.roles.includes(roleFilter);
      const matchesStatus = statusFilter === "all" || (statusFilter === "active" ? user.is_active : !user.is_active);
      return matchesSearch && matchesRole && matchesStatus;
    });
  }, [users, search, roleFilter, statusFilter]);

  const columns = useMemo(
    () =>
      createUsersColumns({
        canManage,
        canResetMFA,
        onView: setDetailsTarget,
        onEdit: (user) => setFormDialog({ mode: "edit", user }),
        onResetPassword: setResetTarget,
        onRevokeSessions: setRevokeTarget,
        onResetMFA: setResetMFATarget,
      }),
    [canManage, canResetMFA],
  );

  const table = useTable({
    features: dataTableFeatures,
    data: filteredUsers,
    columns,
    state: {
      sorting,
      pagination,
    },
    getRowId: (row) => row.id,
    autoResetPageIndex: false,
    onSortingChange: setSorting,
    onPaginationChange: setPagination,
  });

  const handleRevokeSessions = async () => {
    if (!revokeTarget) {
      return;
    }
    setIsRevoking(true);
    try {
      await revokeUserSessions(revokeTarget.id);
      toast.success(`Sessions revoked for ${revokeTarget.username}`);
      setRevokeTarget(null);
      refresh();
    } catch (cause) {
      toast.error(cause instanceof ApiError ? cause.message : "Unable to revoke sessions.");
    } finally {
      setIsRevoking(false);
    }
  };

  const handleResetMFA = async () => {
    if (!resetMFATarget) {
      return;
    }
    setIsResettingMFA(true);
    try {
      await resetUserMFA(resetMFATarget.id);
      toast.success(`MFA reset for ${resetMFATarget.username}`);
      setResetMFATarget(null);
      refresh();
    } catch (cause) {
      toast.error(cause instanceof ApiError ? cause.message : "Unable to reset MFA.");
    } finally {
      setIsResettingMFA(false);
    }
  };

  return (
    <Card>
      <CardHeader className="border-b has-data-[slot=card-action]:grid-cols-1 md:has-data-[slot=card-action]:grid-cols-[1fr_auto]">
        <CardTitle className="text-xl leading-none">Users</CardTitle>
        <CardDescription className="max-w-sm leading-snug">Manage user accounts, roles, and access.</CardDescription>
        <CardAction className="col-start-1 row-start-auto flex w-full flex-wrap justify-start gap-2 justify-self-stretch md:col-start-2 md:row-span-2 md:row-start-1 md:w-auto md:flex-nowrap md:justify-end md:justify-self-end">
          <InputGroup className="h-7 w-full md:w-64">
            <InputGroupAddon align="inline-start">
              <Search className="size-3.5" />
            </InputGroupAddon>
            <InputGroupInput
              className="h-7"
              placeholder="Search users..."
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setPagination((current) => ({ ...current, pageIndex: 0 }));
              }}
            />
          </InputGroup>
          {canManage && (
            <Button size="sm" onClick={() => setFormDialog({ mode: "create", user: null })}>
              <Plus data-icon="inline-start" />
              Add user
            </Button>
          )}
        </CardAction>
      </CardHeader>

      <CardContent className="flex flex-col gap-4 px-0">
        {roleError && (
          <div className="px-4">
            <Alert variant="destructive">
              <CircleAlert />
              <AlertTitle>Role list unavailable</AlertTitle>
              <AlertDescription>{roleError}</AlertDescription>
            </Alert>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 px-4">
          <div className="flex flex-wrap items-center gap-3">
            <Select
              value={roleFilter}
              onValueChange={(value) => {
                setRoleFilter(value);
                setPagination((current) => ({ ...current, pageIndex: 0 }));
              }}
            >
              <SelectTrigger size="sm">
                <span className="text-muted-foreground">Role:</span>
                <SelectValue />
              </SelectTrigger>
              <SelectContent position="popper" align="start">
                <SelectGroup>
                  <SelectItem value="all">All</SelectItem>
                  {roleOptions.map((role) => (
                    <SelectItem key={role} value={role}>
                      {role}
                    </SelectItem>
                  ))}
                </SelectGroup>
              </SelectContent>
            </Select>

            <Select
              value={statusFilter}
              onValueChange={(value) => {
                setStatusFilter(value);
                setPagination((current) => ({ ...current, pageIndex: 0 }));
              }}
            >
              <SelectTrigger size="sm">
                <span className="text-muted-foreground">Status:</span>
                <SelectValue />
              </SelectTrigger>
              <SelectContent position="popper" align="start">
                <SelectGroup>
                  <SelectItem value="all">All</SelectItem>
                  <SelectItem value="active">Active</SelectItem>
                  <SelectItem value="inactive">Inactive</SelectItem>
                </SelectGroup>
              </SelectContent>
            </Select>
          </div>

          <div className="text-muted-foreground text-sm tabular-nums">{filteredUsers.length} users</div>
        </div>

        {isLoading ? (
          <div className="flex flex-col gap-2 px-4">
            {["user-1", "user-2", "user-3", "user-4", "user-5"].map((key) => (
              <Skeleton key={key} className="h-14 w-full" />
            ))}
          </div>
        ) : error ? (
          <div className="px-4">
            <Alert variant="destructive">
              <CircleAlert />
              <AlertTitle>Could not load users</AlertTitle>
              <AlertDescription className="flex flex-col gap-3">
                <span>{error}</span>
                <Button type="button" size="sm" variant="outline" onClick={() => void loadUsers()}>
                  Try again
                </Button>
              </AlertDescription>
            </Alert>
          </div>
        ) : users.length === 0 ? (
          <div className="px-4">
            <Empty className="min-h-48">
              <EmptyHeader>
                <EmptyMedia variant="icon">
                  <Plus />
                </EmptyMedia>
                <EmptyTitle>No users yet</EmptyTitle>
                <EmptyDescription>Create the first user to give access to this workspace.</EmptyDescription>
              </EmptyHeader>
              {canManage && (
                <EmptyContent>
                  <Button onClick={() => setFormDialog({ mode: "create", user: null })}>
                    <Plus data-icon="inline-start" />
                    Add user
                  </Button>
                </EmptyContent>
              )}
            </Empty>
          </div>
        ) : (
          <UsersTable table={table} />
        )}
      </CardContent>

      <UserFormDialog
        open={Boolean(formDialog)}
        mode={formDialog?.mode ?? "create"}
        user={formDialog?.user ?? null}
        assignableRoles={assignableRoles}
        onOpenChange={(open) => !open && setFormDialog(null)}
        onSaved={refresh}
      />
      <ResetPasswordDialog user={resetTarget} onOpenChange={(open) => !open && setResetTarget(null)} />
      <UserDetailsSheet user={detailsTarget} onOpenChange={(open) => !open && setDetailsTarget(null)} />

      <AlertDialog open={Boolean(revokeTarget)} onOpenChange={(open) => !open && setRevokeTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Revoke all sessions?</AlertDialogTitle>
            <AlertDialogDescription>
              {revokeTarget?.username ?? "This user"} will be signed out of every active session and must sign in again.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isRevoking}>Cancel</AlertDialogCancel>
            <AlertDialogAction disabled={isRevoking} onClick={() => void handleRevokeSessions()}>
              {isRevoking && <Spinner />}
              Revoke sessions
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      <AlertDialog open={Boolean(resetMFATarget)} onOpenChange={(open) => !open && setResetMFATarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Reset MFA for this user?</AlertDialogTitle>
            <AlertDialogDescription>
              {resetMFATarget?.username ?? "This user"} will lose two-factor authentication and all active sessions.
              They must sign in again and can set up MFA from their profile.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isResettingMFA}>Cancel</AlertDialogCancel>
            <AlertDialogAction variant="destructive" disabled={isResettingMFA} onClick={() => void handleResetMFA()}>
              {isResettingMFA && <Spinner />}
              Reset MFA
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Card>
  );
}
