"use client";

import { useCallback, useEffect, useState } from "react";

import { CircleAlert, File, Folder, RotateCcw, Trash2 } from "lucide-react";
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
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import { ApiError } from "@/lib/api/client";
import {
  listFileManagerTrash,
  purgeFileManagerTrash,
  restoreFileManagerTrash,
  type TrashItem,
} from "@/lib/api/file-manager";

import { formatBytes, formatRelativeDate } from "./data";

interface TrashSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  ownerId: string | null;
  readOnly: boolean;
  onChanged: () => void;
}

export function TrashSheet({ open, onOpenChange, ownerId, readOnly, onChanged }: TrashSheetProps) {
  const [items, setItems] = useState<TrashItem[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [restoreTarget, setRestoreTarget] = useState<TrashItem | null>(null);
  const [purgeTarget, setPurgeTarget] = useState<TrashItem | null>(null);
  const [isPurging, setIsPurging] = useState(false);

  const loadTrash = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const result = await listFileManagerTrash({ ownerId: ownerId ? ownerId : null, limit: 100 });
      setItems(result.items);
    } catch (cause) {
      setError(cause instanceof ApiError ? cause.message : "Unable to load trash.");
    } finally {
      setIsLoading(false);
    }
  }, [ownerId]);

  useEffect(() => {
    if (open) {
      void loadTrash();
    }
  }, [open, loadTrash]);

  const handleRestore = async () => {
    if (!restoreTarget) {
      return;
    }
    setBusyId(restoreTarget.id);
    try {
      await restoreFileManagerTrash(restoreTarget.type, restoreTarget.id);
      toast.success(`${restoreTarget.name} restored`);
      setRestoreTarget(null);
      await loadTrash();
      onChanged();
    } catch (cause) {
      toast.error(cause instanceof ApiError ? cause.message : "Unable to restore this item.");
      setRestoreTarget(null);
    } finally {
      setBusyId(null);
    }
  };

  const handlePurge = async () => {
    if (!purgeTarget) {
      return;
    }
    setIsPurging(true);
    try {
      await purgeFileManagerTrash(purgeTarget.type, purgeTarget.id);
      toast.success(`${purgeTarget.name} permanently deleted`);
      setPurgeTarget(null);
      await loadTrash();
      onChanged();
    } catch (cause) {
      toast.error(cause instanceof ApiError ? cause.message : "Unable to delete this item.");
    } finally {
      setIsPurging(false);
    }
  };

  return (
    <>
      <Sheet open={open} onOpenChange={onOpenChange}>
        <SheetContent className="w-full min-w-0 overflow-hidden sm:max-w-lg">
          <SheetHeader>
            <div className="flex items-center gap-2">
              <SheetTitle>Trash</SheetTitle>
              {readOnly && <Badge variant="secondary">Read-only</Badge>}
            </div>
            <SheetDescription>
              {readOnly
                ? "Restore and delete actions are disabled for another user's trash."
                : "Restore items or delete them permanently."}
            </SheetDescription>
          </SheetHeader>

          <div className="flex min-h-0 flex-1 flex-col px-4 pb-6">
            {isLoading ? (
              <div className="flex flex-col gap-2">
                {["trash-1", "trash-2", "trash-3", "trash-4"].map((key) => (
                  <Skeleton key={key} className="h-16 w-full" />
                ))}
              </div>
            ) : error ? (
              <div className="flex flex-col gap-3">
                <Alert variant="destructive">
                  <CircleAlert />
                  <AlertTitle>Trash unavailable</AlertTitle>
                  <AlertDescription>{error}</AlertDescription>
                </Alert>
                <Button type="button" variant="outline" onClick={() => void loadTrash()}>
                  Try again
                </Button>
              </div>
            ) : items.length === 0 ? (
              <Empty className="min-h-48">
                <EmptyHeader>
                  <EmptyMedia variant="icon">
                    <Trash2 />
                  </EmptyMedia>
                  <EmptyTitle>Trash is empty</EmptyTitle>
                  <EmptyDescription>Deleted files and folders will appear here.</EmptyDescription>
                </EmptyHeader>
              </Empty>
            ) : (
              <div className="min-h-0 flex-1 overflow-y-auto pr-3">
                <ul className="flex w-full min-w-0 flex-col gap-2">
                  {items.map((item) => {
                    const Icon = item.type === "folder" ? Folder : File;
                    const isBusy = busyId === item.id;
                    return (
                      <li
                        key={`${item.type}-${item.id}`}
                        className="border-border/70 flex w-full min-w-0 flex-col gap-3 rounded-lg border p-3 sm:flex-row sm:items-center"
                      >
                        <div className="flex min-w-0 flex-1 items-center gap-3">
                          <div className="bg-muted text-muted-foreground flex size-9 shrink-0 items-center justify-center rounded-lg">
                            <Icon className="size-4" aria-hidden="true" />
                          </div>
                          <div className="flex min-w-0 flex-1 flex-col gap-1">
                            <span className="truncate text-sm font-medium">{item.name}</span>
                            <span className="text-muted-foreground text-xs">
                              {item.type === "folder"
                                ? `${item.file_count} files, ${item.folder_count} folders`
                                : formatBytes(item.size_bytes)}
                              {" · "}
                              Deleted {formatRelativeDate(item.deleted_at)}
                            </span>
                          </div>
                        </div>
                        {!readOnly && (
                          <div className="flex shrink-0 flex-wrap items-center gap-2 self-end sm:self-auto">
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              disabled={isBusy}
                              onClick={() => setRestoreTarget(item)}
                            >
                              {isBusy ? <Spinner /> : <RotateCcw />}
                              Restore
                            </Button>
                            <Button
                              type="button"
                              size="sm"
                              variant="destructive"
                              aria-label={`Delete ${item.name} permanently`}
                              onClick={() => setPurgeTarget(item)}
                            >
                              <Trash2 />
                              Delete
                            </Button>
                          </div>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}
          </div>
        </SheetContent>
      </Sheet>

      <ConfirmDialog
        open={Boolean(restoreTarget)}
        onOpenChange={(nextOpen) => {
          if (!busyId && !nextOpen) {
            setRestoreTarget(null);
          }
        }}
        title={`Restore this ${restoreTarget?.type ?? "item"}?`}
        description={`"${restoreTarget?.name ?? "This item"}" will be restored to its previous location.`}
        confirmLabel="Restore"
        isPending={Boolean(restoreTarget && busyId === restoreTarget.id)}
        onConfirm={handleRestore}
      />

      <AlertDialog open={Boolean(purgeTarget)} onOpenChange={(value) => !value && setPurgeTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete permanently?</AlertDialogTitle>
            <AlertDialogDescription>
              {purgeTarget?.name} will be removed from storage. This cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isPurging}>Cancel</AlertDialogCancel>
            <AlertDialogAction disabled={isPurging} variant="destructive" onClick={() => void handlePurge()}>
              {isPurging && <Spinner />}
              Delete permanently
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
