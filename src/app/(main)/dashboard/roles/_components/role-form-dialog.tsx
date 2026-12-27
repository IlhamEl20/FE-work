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
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { ApiError } from "@/lib/api/client";
import { createRole, type Permission, type Role, updateRole } from "@/lib/api/roles";

import { PermissionPicker } from "./permission-picker";

const roleNamePattern = /^[a-z0-9][a-z0-9._-]{1,49}$/;

interface RoleFormDialogProps {
  open: boolean;
  mode: "create" | "edit";
  role: Role | null;
  assignablePermissions: Permission[];
  onOpenChange: (open: boolean) => void;
  onSaved: () => void;
}

export function RoleFormDialog({
  open,
  mode,
  role,
  assignablePermissions,
  onOpenChange,
  onSaved,
}: RoleFormDialogProps) {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [selectedPermissions, setSelectedPermissions] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);

  useEffect(() => {
    if (!open) {
      return;
    }
    setError(null);
    setConfirmOpen(false);
    if (mode === "edit" && role) {
      setName(role.name);
      setDescription(role.description);
      setSelectedPermissions([]);
      return;
    }
    setName("");
    setDescription("");
    setSelectedPermissions([]);
  }, [open, mode, role]);

  const isSystemRole = mode === "edit" && role?.is_system;

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);

    const trimmedName = name.trim().toLowerCase();
    const trimmedDescription = description.trim();
    if (!isSystemRole && !roleNamePattern.test(trimmedName)) {
      setError("Role name must be 2 to 50 characters: lowercase letters, numbers, dot, underscore, or hyphen.");
      return;
    }
    if (trimmedDescription.length > 255) {
      setError("Description must be at most 255 characters.");
      return;
    }

    setConfirmOpen(true);
  };

  const handleConfirm = async () => {
    const trimmedName = name.trim().toLowerCase();
    const trimmedDescription = description.trim();
    setIsSubmitting(true);
    try {
      if (mode === "create") {
        await createRole({
          name: trimmedName,
          description: trimmedDescription,
          permissions: selectedPermissions,
        });
        toast.success("Role created");
      } else if (role) {
        await updateRole(role.id, {
          name: isSystemRole ? undefined : trimmedName,
          description: trimmedDescription,
        });
        toast.success("Role updated");
      }
      setConfirmOpen(false);
      onOpenChange(false);
      onSaved();
    } catch (cause) {
      setError(cause instanceof ApiError ? cause.message : "Unable to save the role.");
      setConfirmOpen(false);
    } finally {
      setIsSubmitting(false);
    }
  };

  const confirmDescription =
    mode === "create"
      ? `Create role "${name.trim().toLowerCase()}" with ${selectedPermissions.length} permissions?`
      : `Save changes to role "${role?.name ?? name.trim()}"?`;

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{mode === "create" ? "Create role" : "Edit role"}</DialogTitle>
            <DialogDescription>
              {mode === "create"
                ? "Create a custom role and choose the permissions it grants."
                : "Update the role name and description. Use Manage permissions to change access."}
            </DialogDescription>
          </DialogHeader>

          <form className="flex flex-col gap-4" onSubmit={handleSubmit}>
            {error && (
              <Alert variant="destructive">
                <CircleAlert />
                <AlertTitle>Could not save role</AlertTitle>
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}

            <FieldGroup>
              <Field>
                <FieldLabel htmlFor="role-name">Name</FieldLabel>
                <Input
                  id="role-name"
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  disabled={Boolean(isSystemRole)}
                  placeholder="support"
                  autoCapitalize="none"
                  spellCheck={false}
                />
                <FieldDescription>
                  {isSystemRole
                    ? "System role names cannot be changed."
                    : "Lowercase letters, numbers, dot, underscore, or hyphen. 2 to 50 characters."}
                </FieldDescription>
              </Field>
              <Field>
                <FieldLabel htmlFor="role-description">Description</FieldLabel>
                <Input
                  id="role-description"
                  value={description}
                  onChange={(event) => setDescription(event.target.value)}
                  placeholder="What this role is for"
                  maxLength={255}
                />
              </Field>
              {mode === "create" && (
                <Field>
                  <FieldLabel>Permissions</FieldLabel>
                  <PermissionPicker
                    permissions={assignablePermissions}
                    selected={selectedPermissions}
                    onChange={setSelectedPermissions}
                  />
                  <FieldDescription>{selectedPermissions.length} permissions selected.</FieldDescription>
                </Field>
              )}
            </FieldGroup>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting && <Spinner />}
                {mode === "create" ? "Create role" : "Save changes"}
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
        title={mode === "create" ? "Create role?" : "Save role changes?"}
        description={confirmDescription}
        confirmLabel={mode === "create" ? "Create role" : "Save changes"}
        isPending={isSubmitting}
        onConfirm={handleConfirm}
      />
    </>
  );
}
