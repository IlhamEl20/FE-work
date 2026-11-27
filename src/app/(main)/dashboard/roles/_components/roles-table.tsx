"use client";

import { MoreHorizontal, Pencil, ShieldCheck, Trash2 } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import type { Role } from "@/lib/api/roles";

import { formatRoleDate, roleType } from "./data";

interface RolesTableProps {
  roles: Role[];
  canManage: boolean;
  onView: (role: Role) => void;
  onEdit: (role: Role) => void;
  onManagePermissions: (role: Role) => void;
  onDelete: (role: Role) => void;
}

export function RolesTable({ roles, canManage, onView, onEdit, onManagePermissions, onDelete }: RolesTableProps) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead className="pl-4">Role</TableHead>
          <TableHead>Type</TableHead>
          <TableHead className="hidden lg:table-cell">Permissions</TableHead>
          <TableHead className="hidden md:table-cell">Updated</TableHead>
          <TableHead className="w-16">
            <span className="sr-only">Actions</span>
          </TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {roles.length === 0 ? (
          <TableRow>
            <TableCell colSpan={5} className="text-muted-foreground h-24 text-center">
              No roles match the current filters.
            </TableCell>
          </TableRow>
        ) : (
          roles.map((role) => (
            <TableRow key={role.id}>
              <TableCell className="pl-4">
                <div className="flex min-w-0 flex-col gap-0.5">
                  <span className="truncate text-sm font-medium capitalize">{role.name}</span>
                  <span className="text-muted-foreground truncate text-xs">{role.description || "No description"}</span>
                </div>
              </TableCell>
              <TableCell>
                <Badge variant={role.is_system ? "secondary" : "outline"}>{roleType(role)}</Badge>
              </TableCell>
              <TableCell className="hidden lg:table-cell">
                <div className="flex flex-wrap items-center gap-1.5">
                  {role.permissions.slice(0, 3).map((permission) => (
                    <Badge key={permission} variant="outline" className="font-mono text-[11px]">
                      {permission}
                    </Badge>
                  ))}
                  {role.permissions.length > 3 && (
                    <span className="text-muted-foreground text-xs">+{role.permissions.length - 3}</span>
                  )}
                  {role.permissions.length === 0 && <span className="text-muted-foreground text-xs">None</span>}
                </div>
              </TableCell>
              <TableCell className="text-muted-foreground hidden md:table-cell">
                {formatRoleDate(role.updated_at)}
              </TableCell>
              <TableCell>
                <div className="flex justify-end">
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="icon-sm" aria-label={`Actions for ${role.name}`}>
                        <MoreHorizontal className="size-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="w-52">
                      <DropdownMenuGroup>
                        <DropdownMenuItem onSelect={() => onView(role)}>
                          <ShieldCheck />
                          View details
                        </DropdownMenuItem>
                        {canManage && (
                          <DropdownMenuItem onSelect={() => onEdit(role)}>
                            <Pencil />
                            Edit role
                          </DropdownMenuItem>
                        )}
                        {canManage && role.name !== "superadmin" && (
                          <DropdownMenuItem onSelect={() => onManagePermissions(role)}>
                            <ShieldCheck />
                            Manage permissions
                          </DropdownMenuItem>
                        )}
                      </DropdownMenuGroup>
                      {canManage && !role.is_system && (
                        <>
                          <DropdownMenuSeparator />
                          <DropdownMenuGroup>
                            <DropdownMenuItem variant="destructive" onSelect={() => onDelete(role)}>
                              <Trash2 />
                              Delete role
                            </DropdownMenuItem>
                          </DropdownMenuGroup>
                        </>
                      )}
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              </TableCell>
            </TableRow>
          ))
        )}
      </TableBody>
    </Table>
  );
}
