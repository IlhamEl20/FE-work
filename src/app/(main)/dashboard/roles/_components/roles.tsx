"use client";

import { useCallback, useEffect, useMemo, useState } from "react";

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
import { deleteRole, listPermissions, listRoles, type Permission, type Role } from "@/lib/api/roles";

import { ManagePermissionsDialog } from "./manage-permissions-dialog";
import { RoleDetailsSheet } from "./role-details-sheet";
import { RoleFormDialog } from "./role-form-dialog";
import { RolesTable } from "./roles-table";

type RoleFormState = { mode: "create" | "edit"; role: Role | null } | null;

const PAGE_SIZE = 10;

export function Roles() {
  const { user, hasPermission } = useAuth();
  const canManage = hasPermission("rbac.manage");

  const [roles, setRoles] = useState<Role[]>([]);
  const [permissions, setPermissions] = useState<Permission[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("all");
  const [pageIndex, setPageIndex] = useState(0);
  const [formDialog, setFormDialog] = useState<RoleFormState>(null);
  const [permissionsTarget, setPermissionsTarget] = useState<Role | null>(null);
  const [detailsTarget, setDetailsTarget] = useState<Role | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Role | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const refresh = useCallback(() => {
    setReloadKey((value) => value + 1);
  }, []);

  const loadRoles = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const [rolesResult, permissionsResult] = await Promise.all([listRoles(), listPermissions()]);
      setRoles(rolesResult);
      setPermissions(permissionsResult);
    } catch (cause) {
      setError(cause instanceof ApiError ? cause.message : "Unable to load roles.");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    // Read the counter so the effect reruns after a mutation.
    void reloadKey;
    void loadRoles();
  }, [loadRoles, reloadKey]);

  const isSuperadmin = user?.roles.includes("superadmin") ?? false;
  const assignablePermissions = useMemo(() => {
    if (!user) {
      return [];
    }
    if (isSuperadmin) {
      return permissions;
    }
    return permissions.filter((permission) => user.permissions.includes(permission.key));
  }, [permissions, user, isSuperadmin]);

  const filteredRoles = useMemo(() => {
    const term = search.trim().toLowerCase();
    return roles.filter((role) => {
      const matchesSearch =
        !term || role.name.toLowerCase().includes(term) || role.description.toLowerCase().includes(term);
      const matchesType = typeFilter === "all" || (typeFilter === "system" ? role.is_system : !role.is_system);
      return matchesSearch && matchesType;
    });
  }, [roles, search, typeFilter]);

  const pageCount = Math.max(Math.ceil(filteredRoles.length / PAGE_SIZE), 1);
  const currentPage = Math.min(pageIndex + 1, pageCount);
  const pageRoles = filteredRoles.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);
  const start = filteredRoles.length === 0 ? 0 : (currentPage - 1) * PAGE_SIZE + 1;
  const end = filteredRoles.length === 0 ? 0 : start + pageRoles.length - 1;

  const handleDelete = async () => {
    if (!deleteTarget) {
      return;
    }
    setIsDeleting(true);
    try {
      await deleteRole(deleteTarget.id);
      toast.success(`Role ${deleteTarget.name} deleted`);
      setDeleteTarget(null);
      refresh();
    } catch (cause) {
      toast.error(cause instanceof ApiError ? cause.message : "Unable to delete the role.");
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <h1 className="text-3xl leading-none tracking-tight">Roles &amp; Permissions</h1>
        <p className="text-muted-foreground text-sm">Manage access roles and their effective permissions.</p>
      </div>

      <Card>
        <CardHeader className="border-b has-data-[slot=card-action]:grid-cols-1 md:has-data-[slot=card-action]:grid-cols-[1fr_auto]">
          <CardTitle className="text-xl leading-none">Roles</CardTitle>
          <CardDescription className="max-w-sm leading-snug">
            System roles are protected. Custom roles can be created and adjusted.
          </CardDescription>
          <CardAction className="col-start-1 row-start-auto flex w-full flex-wrap justify-start gap-2 justify-self-stretch md:col-start-2 md:row-span-2 md:row-start-1 md:w-auto md:flex-nowrap md:justify-end md:justify-self-end">
            <InputGroup className="h-7 w-full md:w-64">
              <InputGroupAddon align="inline-start">
                <Search className="size-3.5" />
              </InputGroupAddon>
              <InputGroupInput
                className="h-7"
                placeholder="Search roles..."
                value={search}
                onChange={(event) => {
                  setSearch(event.target.value);
                  setPageIndex(0);
                }}
              />
            </InputGroup>
            <Select
              value={typeFilter}
              onValueChange={(value) => {
                setTypeFilter(value);
                setPageIndex(0);
              }}
            >
              <SelectTrigger size="sm" className="w-32">
                <span className="text-muted-foreground">Type:</span>
                <SelectValue />
              </SelectTrigger>
              <SelectContent position="popper" align="end">
                <SelectGroup>
                  <SelectItem value="all">All</SelectItem>
                  <SelectItem value="system">System</SelectItem>
                  <SelectItem value="custom">Custom</SelectItem>
                </SelectGroup>
              </SelectContent>
            </Select>
            {canManage && (
              <Button size="sm" onClick={() => setFormDialog({ mode: "create", role: null })}>
                <Plus data-icon="inline-start" />
                Create role
              </Button>
            )}
          </CardAction>
        </CardHeader>

        <CardContent className="flex flex-col gap-0 px-0">
          {isLoading ? (
            <div className="flex flex-col gap-2 px-4 py-4">
              {["role-1", "role-2", "role-3", "role-4"].map((key) => (
                <Skeleton key={key} className="h-14 w-full" />
              ))}
            </div>
          ) : error ? (
            <div className="px-4 py-4">
              <Alert variant="destructive">
                <CircleAlert />
                <AlertTitle>Could not load roles</AlertTitle>
                <AlertDescription className="flex flex-col gap-3">
                  <span>{error}</span>
                  <Button type="button" size="sm" variant="outline" onClick={() => void loadRoles()}>
                    Try again
                  </Button>
                </AlertDescription>
              </Alert>
            </div>
          ) : roles.length === 0 ? (
            <div className="px-4 py-4">
              <Empty className="min-h-48">
                <EmptyHeader>
                  <EmptyMedia variant="icon">
                    <Plus />
                  </EmptyMedia>
                  <EmptyTitle>No roles yet</EmptyTitle>
                  <EmptyDescription>Create a custom role to group permissions for your users.</EmptyDescription>
                </EmptyHeader>
                {canManage && (
                  <EmptyContent>
                    <Button onClick={() => setFormDialog({ mode: "create", role: null })}>
                      <Plus data-icon="inline-start" />
                      Create role
                    </Button>
                  </EmptyContent>
                )}
              </Empty>
            </div>
          ) : (
            <>
              <RolesTable
                roles={pageRoles}
                canManage={canManage}
                onView={setDetailsTarget}
                onEdit={(role) => setFormDialog({ mode: "edit", role })}
                onManagePermissions={setPermissionsTarget}
                onDelete={setDeleteTarget}
              />
              <div className="border-border/70 flex flex-col gap-3 border-t px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-muted-foreground text-sm">
                  Showing {start} to {end} of {filteredRoles.length} roles
                </p>
                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={currentPage <= 1}
                    onClick={() => setPageIndex((value) => Math.max(value - 1, 0))}
                  >
                    Previous
                  </Button>
                  <span className="text-muted-foreground text-sm">
                    Page {currentPage} of {pageCount}
                  </span>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={currentPage >= pageCount}
                    onClick={() => setPageIndex((value) => Math.min(value + 1, pageCount - 1))}
                  >
                    Next
                  </Button>
                </div>
              </div>
            </>
          )}
        </CardContent>
      </Card>

      <RoleFormDialog
        open={Boolean(formDialog)}
        mode={formDialog?.mode ?? "create"}
        role={formDialog?.role ?? null}
        assignablePermissions={assignablePermissions}
        onOpenChange={(open) => !open && setFormDialog(null)}
        onSaved={refresh}
      />
      <ManagePermissionsDialog
        role={permissionsTarget}
        assignablePermissions={assignablePermissions}
        onOpenChange={(open) => !open && setPermissionsTarget(null)}
        onSaved={refresh}
      />
      <RoleDetailsSheet
        role={detailsTarget}
        permissions={permissions}
        onOpenChange={(open) => !open && setDetailsTarget(null)}
      />

      <AlertDialog open={Boolean(deleteTarget)} onOpenChange={(open) => !open && setDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete role?</AlertDialogTitle>
            <AlertDialogDescription>
              {deleteTarget?.name ?? "This role"} will be removed. Roles that are still assigned to users cannot be
              deleted.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction disabled={isDeleting} onClick={() => void handleDelete()}>
              {isDeleting && <Spinner />}
              Delete role
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
