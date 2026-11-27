"use client";

import { useCallback, useEffect, useState } from "react";

import { format } from "date-fns";
import { Check, CircleAlert, Copy, Link2, ShieldCheck, Trash2 } from "lucide-react";
import { toast } from "sonner";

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
  const [expiresInDays, setExpiresInDays] = useState("0");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isRevoking, setIsRevoking] = useState(false);
  const [copied, setCopied] = useState(false);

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
      setExpiresInDays("0");
      setCopied(false);
      void loadShare();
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

  const handleCreate = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!target) {
      return;
    }
    const trimmedPassword = password.trim();
    if (trimmedPassword && (trimmedPassword.length < 8 || trimmedPassword.length > 128)) {
      setError("Password must be between 8 and 128 characters.");
      return;
    }

    setError(null);
    setIsSubmitting(true);
    try {
      const result = await createFileManagerShare(target.type, target.id, {
        password: trimmedPassword || undefined,
        expires_in_days: Number(expiresInDays),
      });
      setShare(result);
      setPassword("");
      toast.success("Share link ready");
    } catch (cause) {
      setError(cause instanceof ApiError ? cause.message : "Unable to create the share link.");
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

  return (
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
                  onChange={(event) => setPassword(event.target.value)}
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
            </FieldGroup>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting && <Spinner />}
              Create share link
            </Button>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
