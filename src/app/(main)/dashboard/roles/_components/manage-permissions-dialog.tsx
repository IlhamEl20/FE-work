"use client";

import { useEffect, useState } from "react";

import { CircleAlert } from "lucide-react";
import { toast } from "sonner";

import { ConfirmDialog } from "@/components/confirm-dialog";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Field, FieldDescription, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Spinner } from "@/components/ui/spinner";
import { ApiError } from "@/lib/api/client";
import { type Permission, type Role, setRolePermissions } from "@/lib/api/roles";

import { PermissionPicker } from "./permission-picker";

interface ManagePermissionsDialogProps {
  role: Role | null;
  assignablePermissions: Permission[];
  onOpenChange: (open: boolean) => void;
  onSaved: () => void;
}

export function ManagePermissionsDialog({
  role,
  assignablePermissions,
  onOpenChange,
  onSaved,
}: ManagePermissionsDialogProps) {
  const [selected, setSelected] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);

  useEffect(() => {
    if (role) {
      setSelected(role.permissions);
      setError(null);
      setConfirmOpen(false);
    }
  }, [role]);

  const isSuperadminRole = role?.name === "superadmin";

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!role) {
      return;
    }
    if (isSuperadminRole) {
      setError("Superadmin permissions are fixed and cannot be changed.");
      return;
    }

    setError(null);
    setConfirmOpen(true);
  };

  const handleConfirm = async () => {
    if (!role) {
      return;
    }
    setIsSubmitting(true);
    try {
      await setRolePermissions(role.id, selected);
      setConfirmOpen(false);
      toast.success(`Permissions updated for ${role.name}`);
      onOpenChange(false);
      onSaved();
    } catch (cause) {
      setError(cause instanceof ApiError ? cause.message : "Unable to update permissions.");
      setConfirmOpen(false);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <>
      <Dialog open={Boolean(role)} onOpenChange={onOpenChange}>
        <DialogContent className="sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>Manage permissions</DialogTitle>
            <DialogDescription>
              Choose what the {role?.name ?? "selected"} role can do. Only permissions you already hold can be assigned.
            </DialogDescription>
          </DialogHeader>

          <form className="flex flex-col gap-4" onSubmit={handleSubmit}>
            {isSuperadminRole && (
              <Alert>
                <CircleAlert />
                <AlertTitle>Superadmin permissions are fixed</AlertTitle>
                <AlertDescription>The superadmin role always has full access.</AlertDescription>
              </Alert>
            )}
            {error && (
              <Alert variant="destructive">
                <CircleAlert />
                <AlertTitle>Could not update permissions</AlertTitle>
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}

            <FieldGroup>
              <Field>
                <FieldLabel>Permissions</FieldLabel>
                <PermissionPicker
                  permissions={assignablePermissions}
                  selected={selected}
                  onChange={setSelected}
                  disabled={isSuperadminRole}
                />
                <FieldDescription>{selected.length} permissions selected.</FieldDescription>
              </Field>
            </FieldGroup>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={isSubmitting || isSuperadminRole}>
                {isSubmitting && <Spinner />}
                Save permissions
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={(nextOpen) => {
          if (!isSubmitting) {
            setConfirmOpen(nextOpen);
          }
        }}
        title={`Save permissions for "${role?.name ?? "this role"}"?`}
        description={`Assign ${selected.length} permissions to this role.`}
        confirmLabel="Save permissions"
        isPending={isSubmitting}
        onConfirm={handleConfirm}
      />
    </>
  );
}
