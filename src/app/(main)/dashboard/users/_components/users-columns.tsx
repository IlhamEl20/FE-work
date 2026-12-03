"use client";

import type { ColumnDef } from "@tanstack/react-table";
import { KeyRound, LogOut, MoreHorizontal, Pencil, ShieldOff, UserRound } from "lucide-react";

import { Avatar, AvatarFallback } from "@/components/ui/avatar";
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
import type { User } from "@/lib/api/users";
import type { DataTableFeatures } from "@/lib/data-table-features";
import { getInitials } from "@/lib/utils";

import { formatLastLogin, formatUserDate, orderedRoles, statusFor, statusMeta } from "./data";

interface UsersColumnOptions {
  canManage: boolean;
  canResetMFA: boolean;
  onView: (user: User) => void;
  onEdit: (user: User) => void;
  onResetPassword: (user: User) => void;
  onRevokeSessions: (user: User) => void;
  onResetMFA: (user: User) => void;
}

function StatusBadge({ user }: { user: User }) {
  const status = statusFor(user);
  const meta = statusMeta[status];

  return (
    <Badge className={`gap-1.5 border px-2 py-1 font-medium ${meta.badgeClass}`} variant="outline">
      <span className={`size-1.5 rounded-full ${meta.dotClass}`} />
      {status}
    </Badge>
  );
}

function RolesCell({ user }: { user: User }) {
  const roles = orderedRoles(user);
  if (roles.length === 0) {
    return <span className="text-muted-foreground text-sm">No roles</span>;
  }

  const visible = roles.slice(0, 3);
  const remaining = roles.length - visible.length;

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {visible.map((role, index) => (
        <Badge key={role} variant={index === 0 ? "default" : "outline"} className="capitalize">
          {role}
        </Badge>
      ))}
      {remaining > 0 && <span className="text-muted-foreground text-xs">+{remaining}</span>}
    </div>
  );
}

export function createUsersColumns({
  canManage,
  canResetMFA,
  onView,
  onEdit,
  onResetPassword,
  onRevokeSessions,
  onResetMFA,
}: UsersColumnOptions): ColumnDef<DataTableFeatures, User>[] {
  return [
    {
      accessorKey: "username",
      header: "User",
      cell: ({ row }) => (
        <div className="flex items-center gap-3">
          <Avatar size="lg" className="font-medium">
            <AvatarFallback>{getInitials(row.original.username)}</AvatarFallback>
          </Avatar>
          <div className="min-w-0">
            <div className="text-foreground truncate text-sm font-medium">{row.original.username}</div>
            <div className="text-muted-foreground truncate text-sm">{row.original.email}</div>
          </div>
        </div>
      ),
    },
    {
      id: "roles",
      accessorFn: (row) => row.roles.join(" "),
      header: "Roles",
      enableSorting: false,
      cell: ({ row }) => <RolesCell user={row.original} />,
    },
    {
      id: "status",
      accessorFn: (row) => statusFor(row),
      header: "Status",
      cell: ({ row }) => <StatusBadge user={row.original} />,
    },
    {
      id: "last_login_at",
      accessorFn: (row) => row.last_login_at ?? "",
      header: "Last login",
      cell: ({ row }) => <span className="text-sm">{formatLastLogin(row.original.last_login_at)}</span>,
    },
    {
      accessorKey: "created_at",
      header: "Created",
      cell: ({ row }) => <span className="text-sm">{formatUserDate(row.original.created_at)}</span>,
    },
    {
      id: "actions",
      header: () => <div className="text-right">Actions</div>,
      enableHiding: false,
      enableSorting: false,
      cell: ({ row }) => (
        <div className="text-right">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                aria-label={`Open actions for ${row.original.username}`}
                className="text-muted-foreground hover:bg-muted/50 size-8 rounded-md"
                size="icon-sm"
                variant="ghost"
              >
                <MoreHorizontal className="size-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-48">
              <DropdownMenuGroup>
                <DropdownMenuItem onSelect={() => onView(row.original)}>
                  <UserRound />
                  View details
                </DropdownMenuItem>
                {canManage && (
                  <>
                    <DropdownMenuItem onSelect={() => onEdit(row.original)}>
                      <Pencil />
                      Edit user
                    </DropdownMenuItem>
                    <DropdownMenuItem onSelect={() => onResetPassword(row.original)}>
                      <KeyRound />
                      Reset password
                    </DropdownMenuItem>
                    {canResetMFA && (
                      <DropdownMenuItem variant="destructive" onSelect={() => onResetMFA(row.original)}>
                        <ShieldOff />
                        Reset MFA
                      </DropdownMenuItem>
                    )}
                  </>
                )}
              </DropdownMenuGroup>
              {canManage && (
                <>
                  <DropdownMenuSeparator />
                  <DropdownMenuGroup>
                    <DropdownMenuItem variant="destructive" onSelect={() => onRevokeSessions(row.original)}>
                      <LogOut />
                      Revoke sessions
                    </DropdownMenuItem>
                  </DropdownMenuGroup>
                </>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      ),
    },
  ];
}
