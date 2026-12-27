"use client";

import { useEffect, useState } from "react";

import { CircleAlert } from "lucide-react";
import { toast } from "sonner";

import { ConfirmDialog } from "@/components/confirm-dialog";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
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
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Spinner } from "@/components/ui/spinner";
import { Switch } from "@/components/ui/switch";
import { ApiError } from "@/lib/api/client";
import type { Role } from "@/lib/api/roles";
import { createUser, type User, updateUser } from "@/lib/api/users";

interface UserFormDialogProps {
  open: boolean;
  mode: "create" | "edit";
  user: User | null;
  assignableRoles: Role[];
  onOpenChange: (open: boolean) => void;
  onSaved: () => void;
}

export function UserFormDialog({ open, mode, user, assignableRoles, onOpenChange, onSaved }: UserFormDialogProps) {
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [primaryRole, setPrimaryRole] = useState("");
  const [additionalRoles, setAdditionalRoles] = useState<string[]>([]);
  const [isActive, setIsActive] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);

  useEffect(() => {
    if (!open) {
      return;
    }
    setError(null);
    setPassword("");
    setConfirmOpen(false);
    if (mode === "edit" && user) {
      const primary = user.role ? user.role : (user.roles[0] ?? "");
      setUsername(user.username);
      setEmail(user.email);
      setPrimaryRole(primary);
      setAdditionalRoles(user.roles.filter((role) => role !== primary));
      setIsActive(user.is_active);
      return;
    }

    const defaultRole = assignableRoles.find((role) => role.name === "host")?.name ?? assignableRoles[0]?.name ?? "";
    setUsername("");
    setEmail("");
    setPrimaryRole(defaultRole);
    setAdditionalRoles([]);
    setIsActive(true);
  }, [open, mode, user, assignableRoles]);

  const toggleAdditionalRole = (roleName: string, checked: boolean) => {
    setAdditionalRoles((current) => (checked ? [...current, roleName] : current.filter((role) => role !== roleName)));
  };

  const handlePrimaryRoleChange = (value: string) => {
    setPrimaryRole(value);
    setAdditionalRoles((current) => current.filter((role) => role !== value));
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);

    if (!primaryRole) {
      setError("Select a primary role.");
      return;
    }
    if (mode === "create") {
      if (!username.trim() || !email.trim()) {
        setError("Username and email are required.");
        return;
      }
      if (password.length < 12 || password.length > 128) {
        setError("Password must be between 12 and 128 characters.");
        return;
      }
    }

    setConfirmOpen(true);
  };

  const handleConfirm = async () => {
    const roles = [primaryRole, ...additionalRoles.filter((role) => role !== primaryRole)];
    setIsSubmitting(true);
    try {
      if (mode === "create") {
        await createUser({
          username: username.trim(),
          email: email.trim(),
          password,
          role: primaryRole,
          roles,
        });
        toast.success("User created");
      } else if (user) {
        await updateUser(user.id, {
          role: primaryRole,
          roles,
          is_active: isActive,
        });
        toast.success("User updated");
      }
      setConfirmOpen(false);
      onOpenChange(false);
      onSaved();
    } catch (cause) {
      setError(cause instanceof ApiError ? cause.message : "Unable to save the user.");
      setConfirmOpen(false);
    } finally {
      setIsSubmitting(false);
    }
  };

  const roleOptions = assignableRoles.filter((role) => role.name !== primaryRole);
  const confirmDescription =
    mode === "create"
      ? `Create user "${username.trim()}" with primary role "${primaryRole}"?`
      : `Save role and account status changes for ${user?.username ?? "this user"}?`;

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{mode === "create" ? "Add user" : "Edit user"}</DialogTitle>
            <DialogDescription>
              {mode === "create"
                ? "Create an account and choose the roles this user should have."
                : "Update roles and account status. Username and email cannot be changed."}
            </DialogDescription>
          </DialogHeader>

          <form className="flex flex-col gap-4" onSubmit={handleSubmit}>
            {error && (
              <Alert variant="destructive">
                <CircleAlert />
                <AlertTitle>Could not save user</AlertTitle>
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}

            <FieldGroup>
              <Field>
                <FieldLabel htmlFor="user-username">Username</FieldLabel>
                <Input
                  id="user-username"
                  value={username}
                  onChange={(event) => setUsername(event.target.value)}
                  disabled={mode === "edit"}
                  autoComplete="off"
                />
              </Field>
              <Field>
                <FieldLabel htmlFor="user-email">Email</FieldLabel>
                <Input
                  id="user-email"
                  type="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  disabled={mode === "edit"}
                  autoComplete="off"
                />
              </Field>
              {mode === "create" && (
                <Field>
                  <FieldLabel htmlFor="user-password">Password</FieldLabel>
                  <Input
                    id="user-password"
                    type="password"
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    autoComplete="new-password"
                  />
                  <FieldDescription>Use 12 to 128 characters, different from username and email.</FieldDescription>
                </Field>
              )}
              <Field>
                <FieldLabel>Primary role</FieldLabel>
                <Select value={primaryRole} onValueChange={handlePrimaryRoleChange}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select a role" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectGroup>
                      {assignableRoles.map((role) => (
                        <SelectItem key={role.name} value={role.name}>
                          {role.name}
                        </SelectItem>
                      ))}
                    </SelectGroup>
                  </SelectContent>
                </Select>
              </Field>
              {roleOptions.length > 0 && (
                <Field>
                  <FieldLabel>Additional roles</FieldLabel>
                  <div className="border-border/70 max-h-44 overflow-y-auto rounded-lg border p-3">
                    <div className="flex flex-col gap-3">
                      {roleOptions.map((role) => (
                        <div key={role.name} className="flex items-start gap-2 text-sm">
                          <Checkbox
                            aria-label={`Toggle ${role.name} role`}
                            checked={additionalRoles.includes(role.name)}
                            onCheckedChange={(checked) => toggleAdditionalRole(role.name, Boolean(checked))}
                          />
                          <span className="grid gap-0.5">
                            <span className="font-medium capitalize">{role.name}</span>
                            {role.description && (
                              <span className="text-muted-foreground text-xs">{role.description}</span>
                            )}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </Field>
              )}
              {mode === "edit" && (
                <Field orientation="horizontal">
                  <FieldLabel htmlFor="user-active">Account active</FieldLabel>
                  <Switch id="user-active" checked={isActive} onCheckedChange={setIsActive} />
                </Field>
              )}
            </FieldGroup>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={isSubmitting || assignableRoles.length === 0}>
                {isSubmitting && <Spinner />}
                {mode === "create" ? "Create user" : "Save changes"}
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
        title={mode === "create" ? "Create user?" : "Save user changes?"}
        description={confirmDescription}
        confirmLabel={mode === "create" ? "Create user" : "Save changes"}
        isPending={isSubmitting}
        onConfirm={handleConfirm}
      />
    </>
  );
}
