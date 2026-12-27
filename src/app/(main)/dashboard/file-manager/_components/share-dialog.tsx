"use client";

import { useCallback, useEffect, useState } from "react";

import { format } from "date-fns";
import { Check, CircleAlert, Copy, Link2, ShieldCheck, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { ConfirmDialog } from "@/components/confirm-dialog";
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
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Spinner } from "@/components/ui/spinner";
import { Switch } from "@/components/ui/switch";
import { ApiError } from "@/lib/api/client";
import {
  createFileManagerShare,
  type FileManagerItemType,
  type FileManagerShare,
  getFileManagerShare,
  revokeFileManagerShare,
} from "@/lib/api/file-manager";

export interface ShareTarget {
  type: FileManagerItemType;
  id: string;
  name: string;
}

interface ShareDialogProps {
  target: ShareTarget | null;
  onOpenChange: (open: boolean) => void;
}

const expiryOptions = [
  { value: "0", label: "No expiry" },
  { value: "1", label: "1 day" },
  { value: "7", label: "7 days" },
  { value: "30", label: "30 days" },
  { value: "90", label: "90 days" },
] as const;

export function ShareDialog({ target, onOpenChange }: ShareDialogProps) {
  const [share, setShare] = useState<FileManagerShare | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [password, setPassword] = useState("");
  const [allowUpload, setAllowUpload] = useState(false);
  const [expiresInDays, setExpiresInDays] = useState("0");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isRevoking, setIsRevoking] = useState(false);
  const [copied, setCopied] = useState(false);
  const [confirmCreateOpen, setConfirmCreateOpen] = useState(false);
  const [pendingUploadToggle, setPendingUploadToggle] = useState<boolean | null>(null);

  const loadShare = useCallback(async () => {
    if (!target) {
      return;
    }
    setIsLoading(true);
    setError(null);
    setShare(null);
    try {
      const result = await getFileManagerShare(target.type, target.id);
      setShare(result);
    } catch (cause) {
      if (cause instanceof ApiError && cause.status === 404) {
        setShare(null);
      } else {
        setError(cause instanceof ApiError ? cause.message : "Unable to load the share link.");
      }
    } finally {
      setIsLoading(false);
    }
  }, [target]);

  useEffect(() => {
    if (target) {
      setPassword("");
      setAllowUpload(false);
      setExpiresInDays("0");
      setCopied(false);
      setConfirmCreateOpen(false);
      setPendingUploadToggle(null);
      void loadShare();
    } else {
      setConfirmCreateOpen(false);
      setPendingUploadToggle(null);
    }
  }, [target, loadShare]);

  const handleCopy = async () => {
    if (!share?.share_url) {
      return;
    }
    try {
      await navigator.clipboard.writeText(share.share_url);
      setCopied(true);
      toast.success("Share link copied");
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Copy failed. Select the link and copy it manually.");
    }
  };

  const handleCreate = (event: React.FormEvent) => {
    event.preventDefault();
    if (!target) {
      return;
    }
    const trimmedPassword = password.trim();
    if (trimmedPassword && (trimmedPassword.length < 8 || trimmedPassword.length > 128)) {
      setError("Password must be between 8 and 128 characters.");
      return;
    }
    if (target.type === "folder" && allowUpload && !trimmedPassword) {
      setError("Password is required to allow uploads.");
      return;
    }

    setError(null);
    setConfirmCreateOpen(true);
  };

  const handleConfirmCreate = async () => {
    if (!target) {
      return;
    }
    const trimmedPassword = password.trim();
    setIsSubmitting(true);
    try {
      const result = await createFileManagerShare(target.type, target.id, {
        password: trimmedPassword || undefined,
        expires_in_days: Number(expiresInDays),
        allow_upload: target.type === "folder" ? allowUpload : undefined,
      });
      setShare(result);
      setPassword("");
      setAllowUpload(false);
      setConfirmCreateOpen(false);
      toast.success("Share link ready");
    } catch (cause) {
      setError(cause instanceof ApiError ? cause.message : "Unable to create the share link.");
      setConfirmCreateOpen(false);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRevoke = async () => {
    if (!target) {
      return;
    }
    setIsRevoking(true);
    try {
      await revokeFileManagerShare(target.type, target.id);
      setShare(null);
      toast.success("Share link revoked");
    } catch (cause) {
      toast.error(cause instanceof ApiError ? cause.message : "Unable to revoke the share link.");
    } finally {
      setIsRevoking(false);
    }
  };

  const handleToggleUpload = (enabled: boolean) => {
    if (!target || !share) {
      return;
    }
    if (enabled && !share.has_password) {
      toast.error("Set a share password before allowing uploads.");
      return;
    }
    setPendingUploadToggle(enabled);
  };

  const handleConfirmToggleUpload = async () => {
    if (!target || !share || pendingUploadToggle === null) {
      return;
    }
    const enabled = pendingUploadToggle;
    setIsSubmitting(true);
    try {
      const result = await createFileManagerShare(target.type, target.id, { allow_upload: enabled });
      setShare(result);
      toast.success(enabled ? "Uploads enabled" : "Uploads disabled");
      setPendingUploadToggle(null);
    } catch (cause) {
      toast.error(cause instanceof ApiError ? cause.message : "Unable to update upload setting.");
      setPendingUploadToggle(null);
    } finally {
      setIsSubmitting(false);
    }
  };

  const expiryLabel = expiryOptions.find((option) => option.value === expiresInDays)?.label ?? "No expiry";
  const shareDescription = [
    `Create a public share link for "${target?.name ?? "this item"}"?`,
    password.trim() ? "Password protection will be enabled." : "No password will be set.",
    `Expiry: ${expiryLabel}.`,
    target?.type === "folder" && allowUpload ? "Visitors will be allowed to upload files." : "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <>
      <Dialog open={Boolean(target)} onOpenChange={onOpenChange}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Share {target?.name ?? "item"}</DialogTitle>
            <DialogDescription>
              Create a public link that anyone can use to browse or download this {target?.type ?? "item"}.
            </DialogDescription>
          </DialogHeader>

          {isLoading ? (
            <div className="flex items-center justify-center gap-2 py-8">
              <Spinner />
              <span className="text-muted-foreground text-sm">Loading share link...</span>
            </div>
          ) : error ? (
            <div className="flex flex-col gap-3">
              <Alert variant="destructive">
                <CircleAlert />
                <AlertTitle>Share link unavailable</AlertTitle>
                <AlertDescription>{error}</AlertDescription>
              </Alert>
              <Button type="button" variant="outline" onClick={() => void loadShare()}>
                Try again
              </Button>
            </div>
          ) : share ? (
            <div className="flex flex-col gap-4">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="outline">
                  <Link2 />
                  Active
                </Badge>
                {share.has_password && (
                  <Badge variant="outline">
                    <ShieldCheck />
                    Password protected
                  </Badge>
                )}
                {share.allow_upload && <Badge variant="secondary">Uploads enabled</Badge>}
                <Badge variant="outline">
                  {share.expires_at ? `Expires ${format(new Date(share.expires_at), "MMM d, yyyy")}` : "No expiry"}
                </Badge>
              </div>

              <div className="flex flex-col gap-2">
                <FieldLabel htmlFor="share-link">Public link</FieldLabel>
                <div className="flex gap-2">
                  <Input id="share-link" readOnly value={share.share_url ?? ""} className="font-mono text-xs" />
                  <Button type="button" variant="outline" onClick={handleCopy} aria-label="Copy share link">
                    {copied ? <Check /> : <Copy />}
                    {copied ? "Copied" : "Copy"}
                  </Button>
                </div>
                <p className="text-muted-foreground text-xs">
                  Anyone with this link can view and download the shared content.
                </p>
              </div>

              {target?.type === "folder" && (
                <div className="flex items-center justify-between gap-3 rounded-lg border p-3">
                  <div className="flex flex-col gap-0.5">
                    <FieldLabel htmlFor="share-allow-upload">Allow visitors to upload files</FieldLabel>
                    <p className="text-muted-foreground text-xs">
                      {share.has_password
                        ? `Password required · max ${share.upload_max_mb ?? 10} MB per file · ${share.upload_total_mb ?? 100} MB total`
                        : "Revoke this link and create a new share with a password to enable uploads."}
                    </p>
                  </div>
                  <Switch
                    id="share-allow-upload"
                    checked={share.allow_upload}
                    disabled={!share.has_password || isSubmitting}
                    onCheckedChange={(checked) => void handleToggleUpload(checked)}
                  />
                </div>
              )}

              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button type="button" variant="destructive" disabled={isRevoking}>
                    <Trash2 />
                    Revoke share link
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>Revoke this share link?</AlertDialogTitle>
                    <AlertDialogDescription>
                      The public link stops working immediately. You can create a new link later.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                    <AlertDialogAction onClick={() => void handleRevoke()}>Revoke link</AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            </div>
          ) : (
            <form className="flex flex-col gap-4" onSubmit={handleCreate}>
              <FieldGroup>
                <Field>
                  <FieldLabel htmlFor="share-password">Password (optional)</FieldLabel>
                  <Input
                    id="share-password"
                    type="password"
                    value={password}
                    onChange={(event) => {
                      setPassword(event.target.value);
                      if (event.target.value.trim().length < 8) {
                        setAllowUpload(false);
                      }
                    }}
                    placeholder="Leave empty for no password"
                    autoComplete="new-password"
                  />
                </Field>
                <Field>
                  <FieldLabel>Link expiry</FieldLabel>
                  <Select value={expiresInDays} onValueChange={setExpiresInDays}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectGroup>
                        {expiryOptions.map((option) => (
                          <SelectItem key={option.value} value={option.value}>
                            {option.label}
                          </SelectItem>
                        ))}
                      </SelectGroup>
                    </SelectContent>
                  </Select>
                </Field>
                {target?.type === "folder" && (
                  <Field orientation="horizontal">
                    <div className="flex flex-col gap-0.5">
                      <FieldLabel htmlFor="share-allow-upload-create">Allow uploads</FieldLabel>
                      <p className="text-muted-foreground text-xs">
                        Requires a password. Max 10 MB per file, 100 MB total per share.
                      </p>
                    </div>
                    <Switch
                      id="share-allow-upload-create"
                      checked={allowUpload}
                      disabled={password.trim().length < 8}
                      onCheckedChange={setAllowUpload}
                    />
                  </Field>
                )}
              </FieldGroup>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting && <Spinner />}
                Create share link
              </Button>
            </form>
          )}
        </DialogContent>
      </Dialog>
      <ConfirmDialog
        open={confirmCreateOpen}
        onOpenChange={(nextOpen) => {
          if (!isSubmitting) {
            setConfirmCreateOpen(nextOpen);
          }
        }}
        title="Create share link?"
        description={shareDescription}
        confirmLabel="Create share link"
        isPending={isSubmitting}
        onConfirm={handleConfirmCreate}
      />
      <ConfirmDialog
        open={pendingUploadToggle !== null}
        onOpenChange={(nextOpen) => {
          if (!isSubmitting && !nextOpen) {
            setPendingUploadToggle(null);
          }
        }}
        title={pendingUploadToggle ? "Enable uploads for this share?" : "Disable uploads for this share?"}
        description={
          pendingUploadToggle
            ? "Visitors with the share link and password will be able to upload files."
            : "Visitors will no longer be able to upload files to this share."
        }
        confirmLabel={pendingUploadToggle ? "Enable uploads" : "Disable uploads"}
        variant={pendingUploadToggle ? "default" : "destructive"}
        isPending={isSubmitting}
        onConfirm={handleConfirmToggleUpload}
      />
    </>
  );
}
