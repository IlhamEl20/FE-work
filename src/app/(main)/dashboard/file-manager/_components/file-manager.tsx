"use client";

import { Fragment, useCallback, useEffect, useMemo, useRef, useState } from "react";

import { CircleAlert, FolderPlus, Grid2X2, List, Trash2, Upload } from "lucide-react";
import { toast } from "sonner";

import { useAuth } from "@/components/auth/auth-provider";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { FilePreviewDialog } from "@/components/file-preview-dialog";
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
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { Button } from "@/components/ui/button";
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { Progress } from "@/components/ui/progress";
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { ApiError } from "@/lib/api/client";
import {
  deleteFileManagerFilePermanently,
  downloadFileManagerFile,
  type FileManagerFile,
  type FileManagerFolder,
  type FileManagerItems,
  type FileManagerItemType,
  type FileManagerOwnerSpace,
  type FileManagerSort,
  listFileManagerItems,
  listFileManagerOwners,
  trashFileManagerFile,
  trashFileManagerFolder,
  updateFileManagerFile,
  uploadFileManagerFile,
} from "@/lib/api/file-manager";

import { type FileManagerView, formatTransferRate } from "./data";
import { FileDropSurface } from "./file-drop-surface";
import { FileGridView } from "./file-grid-view";
import { FileListView } from "./file-list-view";
import { type FileManagerFilter, FileManagerToolbar } from "./file-manager-toolbar";
import { FoldersSection } from "./folders-section";
import { NewFolderDialog } from "./new-folder-dialog";
import { RenameDialog, type RenameTarget } from "./rename-dialog";
import { ShareDialog, type ShareTarget } from "./share-dialog";
import { TrashSheet } from "./trash-sheet";

interface FileManagerProps {
  initialView: FileManagerView;
}

interface DeleteTarget {
  type: FileManagerItemType;
  id: string;
  name: string;
  mode: "trash" | "permanent";
}

interface StarTarget {
  file: FileManagerFile;
  next: boolean;
}

interface UploadState {
  id: string;
  name: string;
  progress: number;
  bytesPerSecond: number;
  status: "uploading" | "done" | "error";
  message?: string;
}

function uploadStatusLabel(upload: UploadState): string {
  if (upload.status === "error") {
    return upload.message ?? "Upload failed.";
  }
  if (upload.status === "done") {
    return "Done";
  }
  return `${upload.progress}% | ${formatTransferRate(upload.bytesPerSecond)}`;
}

function deleteDialogDescription(target: DeleteTarget | null): string {
  if (!target) {
    return "";
  }
  if (target.mode === "permanent") {
    return `${target.name} will be permanently deleted from storage. This cannot be undone.`;
  }
  if (target.type === "folder") {
    return `${target.name} and everything inside it will be moved to trash.`;
  }
  return `${target.name} will be moved to trash.`;
}

function starDialogDescription(target: StarTarget | null): string {
  if (!target) {
    return "";
  }
  return target.next
    ? `${target.file.name} will be added to starred files.`
    : `${target.file.name} will be removed from starred files.`;
}

export function FileManager({ initialView }: FileManagerProps) {
  const { user, hasPermission, hasRole } = useAuth();
  const isSuperadmin = hasRole("superadmin");

  const [view, setView] = useState<FileManagerView>(initialView);
  const [folderId, setFolderId] = useState<string | null>(null);
  const [ownerId, setOwnerId] = useState("");
  const [query, setQuery] = useState("");
  const debouncedQuery = useDebouncedValue(query, 300);
  const [filter, setFilter] = useState<FileManagerFilter>("all");
  const [sort, setSort] = useState<FileManagerSort>("updated_at");
  const [limit, setLimit] = useState(100);
  const [items, setItems] = useState<FileManagerItems | null>(null);
  const [owners, setOwners] = useState<FileManagerOwnerSpace[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [newFolderOpen, setNewFolderOpen] = useState(false);
  const [renameTarget, setRenameTarget] = useState<RenameTarget | null>(null);
  const [shareTarget, setShareTarget] = useState<ShareTarget | null>(null);
  const [previewTarget, setPreviewTarget] = useState<FileManagerFile | null>(null);
  const [trashOpen, setTrashOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<DeleteTarget | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [starTarget, setStarTarget] = useState<StarTarget | null>(null);
  const [isStarring, setIsStarring] = useState(false);
  const [uploads, setUploads] = useState<UploadState[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const requestId = useRef(0);

  const viewingOtherOwner = Boolean(ownerId && ownerId !== user?.id);
  const canWrite = hasPermission("files.write") && !viewingOtherOwner;
  const canDelete = hasPermission("files.delete") && !viewingOtherOwner;
  const canShare = hasPermission("files.share") && !viewingOtherOwner;
  const hasFilters = Boolean(debouncedQuery || filter !== "all");

  const refresh = useCallback(() => {
    setReloadKey((value) => value + 1);
  }, []);

  useEffect(() => {
    if (!isSuperadmin) {
      return;
    }
    let cancelled = false;
    listFileManagerOwners()
      .then((result) => {
        if (!cancelled) {
          setOwners(result);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setOwners([]);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [isSuperadmin]);

  const loadItems = useCallback(async () => {
    const id = ++requestId.current;
    setIsLoading(true);
    setError(null);
    try {
      const result = await listFileManagerItems({
        folderId: folderId ?? undefined,
        ownerId: ownerId || undefined,
        query: debouncedQuery,
        type: "all",
        starred: filter === "starred" ? true : undefined,
        shared: filter === "shared" ? true : undefined,
        sort,
        order: sort === "name" ? "asc" : "desc",
        limit,
      });
      if (id !== requestId.current) {
        return;
      }
      setItems(result);
    } catch (cause) {
      if (id !== requestId.current) {
        return;
      }
      if (cause instanceof ApiError && cause.status === 404 && folderId) {
        setFolderId(null);
        return;
      }
      setError(cause instanceof ApiError ? cause.message : "Unable to load your files.");
    } finally {
      if (id === requestId.current) {
        setIsLoading(false);
      }
    }
  }, [folderId, ownerId, debouncedQuery, filter, sort, limit]);

  useEffect(() => {
    // Read the counter so the effect reruns after a mutation.
    void reloadKey;
    void loadItems();
  }, [loadItems, reloadKey]);

  const ownerName = useMemo(
    () => owners.find((owner) => owner.id === ownerId)?.username ?? items?.owner?.username ?? "This user",
    [owners, ownerId, items],
  );

  const handleOwnerChange = (value: string) => {
    setOwnerId(value === "me" ? "" : value);
    setFolderId(null);
    setQuery("");
    setLimit(100);
  };

  const openFolder = (folder: FileManagerFolder) => {
    setFolderId(folder.id);
    setQuery("");
    setLimit(100);
  };

  const goToFolder = (id: string | null) => {
    setFolderId(id);
    setQuery("");
    setLimit(100);
  };

  const handleQueryChange = (value: string) => {
    setQuery(value);
    setLimit(100);
  };

  const handleFilterChange = (value: FileManagerFilter) => {
    setFilter(value);
    setLimit(100);
  };

  const handleSortChange = (value: FileManagerSort) => {
    setSort(value);
    setLimit(100);
  };

  const requestToggleStar = (file: FileManagerFile) => {
    setStarTarget({ file, next: !file.starred });
  };

  const handleConfirmToggleStar = async () => {
    if (!starTarget) {
      return;
    }
    const { file, next } = starTarget;
    setIsStarring(true);
    setItems((current) =>
      current
        ? {
            ...current,
            files: current.files.map((item) => (item.id === file.id ? { ...item, starred: next } : item)),
          }
        : current,
    );
    try {
      await updateFileManagerFile(file.id, { starred: next });
      setStarTarget(null);
    } catch (cause) {
      setItems((current) =>
        current
          ? {
              ...current,
              files: current.files.map((item) => (item.id === file.id ? { ...item, starred: file.starred } : item)),
            }
          : current,
      );
      toast.error(cause instanceof ApiError ? cause.message : "Unable to update this file.");
      setStarTarget(null);
    } finally {
      setIsStarring(false);
    }
  };

  const handleDownload = async (file: FileManagerFile) => {
    try {
      const blob = await downloadFileManagerFile(file.id);
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = file.name;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (cause) {
      toast.error(cause instanceof ApiError ? cause.message : "Unable to download this file.");
    }
  };

  const handlePreview = (file: FileManagerFile) => {
    setPreviewTarget(file);
  };

  const uploadFiles = async (files: File[], targetFolderId: string | null = folderId) => {
    const pending: UploadState[] = files.map((file) => ({
      id: crypto.randomUUID(),
      name: file.name,
      progress: 0,
      bytesPerSecond: 0,
      status: "uploading",
    }));
    setUploads((current) => [...pending, ...current]);

    for (let index = 0; index < files.length; index += 1) {
      const file = files[index];
      const item = pending[index];
      try {
        await uploadFileManagerFile(file, targetFolderId, (progress) => {
          setUploads((current) =>
            current.map((upload) =>
              upload.id === item.id
                ? { ...upload, progress: progress.percent, bytesPerSecond: progress.bytesPerSecond }
                : upload,
            ),
          );
        });
        setUploads((current) =>
          current.map((upload) => (upload.id === item.id ? { ...upload, progress: 100, status: "done" } : upload)),
        );
        toast.success(`${file.name} uploaded`);
      } catch (cause) {
        const message = cause instanceof ApiError ? cause.message : "Upload failed.";
        setUploads((current) =>
          current.map((upload) => (upload.id === item.id ? { ...upload, status: "error", message } : upload)),
        );
        toast.error(`${file.name}: ${message}`);
      }
    }

    refresh();
    window.setTimeout(() => {
      setUploads((current) => current.filter((upload) => !pending.some((item) => item.id === upload.id)));
    }, 4000);
  };

  const handleFileInput = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files ?? []);
    event.target.value = "";
    if (files.length > 0) {
      void uploadFiles(files);
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) {
      return;
    }
    setIsDeleting(true);
    try {
      if (deleteTarget.mode === "permanent") {
        await deleteFileManagerFilePermanently(deleteTarget.id);
        toast.success(`${deleteTarget.name} permanently deleted`);
      } else if (deleteTarget.type === "folder") {
        await trashFileManagerFolder(deleteTarget.id);
        toast.success(`${deleteTarget.name} moved to trash`);
      } else {
        await trashFileManagerFile(deleteTarget.id);
        toast.success(`${deleteTarget.name} moved to trash`);
      }
      setDeleteTarget(null);
      refresh();
    } catch (cause) {
      const fallback =
        deleteTarget.mode === "permanent"
          ? "Unable to permanently delete this file."
          : "Unable to move this item to trash.";
      toast.error(cause instanceof ApiError ? cause.message : fallback);
    } finally {
      setIsDeleting(false);
    }
  };

  const rootLabel = viewingOtherOwner ? ownerName : "My files";
  const breadcrumb = items?.breadcrumb ?? [];
  const activeFolderName = breadcrumb.length > 0 ? breadcrumb[breadcrumb.length - 1].name : rootLabel;
  const folders = items?.folders ?? [];
  const files = items?.files ?? [];
  const isInitialLoading = isLoading && !items;

  return (
    <FileDropSurface
      enabled={canWrite}
      label={`Drop files to upload to ${activeFolderName}`}
      onFiles={(files) => void uploadFiles(files)}
    >
      <div className="flex flex-col gap-4">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div className="flex flex-col gap-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-3xl leading-none tracking-tight">
                {viewingOtherOwner ? `${ownerName}'s files` : "My files"}
              </h1>
              {viewingOtherOwner && <Badge variant="secondary">Read-only</Badge>}
            </div>
            <p className="text-muted-foreground text-sm">Organize, share, and find workspace files.</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {isSuperadmin && (
              <Select value={ownerId || "me"} onValueChange={handleOwnerChange}>
                <SelectTrigger size="sm" className="w-44">
                  <SelectValue placeholder="My files" />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    <SelectItem value="me">My files</SelectItem>
                    {owners.map((owner) => (
                      <SelectItem key={owner.id} value={owner.id}>
                        {owner.username}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                </SelectContent>
              </Select>
            )}
            <Button variant="outline" onClick={() => setTrashOpen(true)}>
              <Trash2 data-icon="inline-start" />
              Trash
            </Button>
            {canWrite && (
              <>
                <Button variant="outline" onClick={() => setNewFolderOpen(true)}>
                  <FolderPlus data-icon="inline-start" />
                  New folder
                </Button>
                <Button onClick={() => fileInputRef.current?.click()}>
                  <Upload data-icon="inline-start" />
                  Upload
                </Button>
              </>
            )}
          </div>
        </div>

        <input ref={fileInputRef} type="file" multiple className="hidden" onChange={handleFileInput} />

        {uploads.length > 0 && (
          <div className="border-border/70 flex flex-col gap-2 rounded-xl border p-3">
            {uploads.map((upload) => (
              <div key={upload.id} className="flex flex-col gap-1">
                <div className="flex items-center justify-between gap-3 text-sm">
                  <span className="truncate">{upload.name}</span>
                  <span className={upload.status === "error" ? "text-destructive" : "text-muted-foreground"}>
                    {uploadStatusLabel(upload)}
                  </span>
                </div>
                <Progress value={upload.progress} aria-label={`Upload progress for ${upload.name}`} />
              </div>
            ))}
          </div>
        )}

        <FileManagerToolbar
          query={query}
          onQueryChange={handleQueryChange}
          filter={filter}
          onFilterChange={handleFilterChange}
          sort={sort}
          onSortChange={handleSortChange}
        />

        <Breadcrumb>
          <BreadcrumbList>
            <BreadcrumbItem>
              {breadcrumb.length > 0 ? (
                <BreadcrumbLink asChild>
                  <button type="button" onClick={() => goToFolder(null)}>
                    {rootLabel}
                  </button>
                </BreadcrumbLink>
              ) : (
                <BreadcrumbPage>{rootLabel}</BreadcrumbPage>
              )}
            </BreadcrumbItem>
            {breadcrumb.map((crumb, index) => (
              <Fragment key={crumb.id ?? "root"}>
                <BreadcrumbSeparator />
                <BreadcrumbItem>
                  {index === breadcrumb.length - 1 ? (
                    <BreadcrumbPage>{crumb.name}</BreadcrumbPage>
                  ) : (
                    <BreadcrumbLink asChild>
                      <button type="button" onClick={() => goToFolder(crumb.id)}>
                        {crumb.name}
                      </button>
                    </BreadcrumbLink>
                  )}
                </BreadcrumbItem>
              </Fragment>
            ))}
          </BreadcrumbList>
        </Breadcrumb>

        {error ? (
          <Alert variant="destructive">
            <CircleAlert />
            <AlertTitle>Could not load files</AlertTitle>
            <AlertDescription className="flex flex-col gap-3">
              <span>{error}</span>
              <Button type="button" size="sm" variant="outline" onClick={() => void loadItems()}>
                Try again
              </Button>
            </AlertDescription>
          </Alert>
        ) : isInitialLoading ? (
          <div className="flex flex-col gap-4">
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
              {["folder-1", "folder-2", "folder-3", "folder-4"].map((key) => (
                <Skeleton key={key} className="h-28 w-full" />
              ))}
            </div>
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {["file-1", "file-2", "file-3", "file-4"].map((key) => (
                <Skeleton key={key} className="h-52 w-full" />
              ))}
            </div>
          </div>
        ) : (
          <>
            {folders.length > 0 && (
              <FoldersSection
                folders={folders}
                canWrite={canWrite}
                canDelete={canDelete}
                canShare={canShare}
                onOpen={openFolder}
                onShare={(folder) => setShareTarget({ type: "folder", id: folder.id, name: folder.name })}
                onRename={(folder) => setRenameTarget({ type: "folder", id: folder.id, name: folder.name })}
                onTrash={(folder) =>
                  setDeleteTarget({ type: "folder", id: folder.id, name: folder.name, mode: "trash" })
                }
                onDropFiles={(folder, files) => void uploadFiles(files, folder.id)}
              />
            )}

            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-2">
                  <h2 className="text-lg font-medium">Files</h2>
                  <span className="text-muted-foreground text-sm">{items?.pagination.total ?? 0}</span>
                </div>
                <ToggleGroup
                  type="single"
                  variant="outline"
                  size="sm"
                  spacing={0}
                  value={view}
                  onValueChange={(value) => value && setView(value as FileManagerView)}
                  aria-label="File view"
                >
                  <ToggleGroupItem value="grid" aria-label="Grid view">
                    <Grid2X2 />
                  </ToggleGroupItem>
                  <ToggleGroupItem value="list" aria-label="List view">
                    <List />
                  </ToggleGroupItem>
                </ToggleGroup>
              </div>

              {files.length === 0 ? (
                <Empty className="min-h-48">
                  <EmptyHeader>
                    <EmptyMedia variant="icon">
                      <FolderPlus />
                    </EmptyMedia>
                    <EmptyTitle>{hasFilters ? "No matches" : "No files yet"}</EmptyTitle>
                    <EmptyDescription>
                      {hasFilters
                        ? "Try a different search term or filter."
                        : folders.length > 0
                          ? "Upload a file to this folder, or drag files here."
                          : "Upload a file, drag files here, or create a folder to get started."}
                    </EmptyDescription>
                  </EmptyHeader>
                  {canWrite && !hasFilters && (
                    <EmptyContent>
                      <div className="flex flex-wrap items-center justify-center gap-2">
                        <Button variant="outline" onClick={() => setNewFolderOpen(true)}>
                          <FolderPlus data-icon="inline-start" />
                          New folder
                        </Button>
                        <Button onClick={() => fileInputRef.current?.click()}>
                          <Upload data-icon="inline-start" />
                          Upload
                        </Button>
                      </div>
                    </EmptyContent>
                  )}
                </Empty>
              ) : view === "grid" ? (
                <FileGridView
                  files={files}
                  canWrite={canWrite}
                  canDelete={canDelete}
                  canShare={canShare}
                  onPreview={handlePreview}
                  onToggleStar={requestToggleStar}
                  onDownload={handleDownload}
                  onShare={(file) => setShareTarget({ type: "file", id: file.id, name: file.name })}
                  onRename={(file) => setRenameTarget({ type: "file", id: file.id, name: file.name })}
                  onTrash={(file) => setDeleteTarget({ type: "file", id: file.id, name: file.name, mode: "trash" })}
                  onDeletePermanently={(file) =>
                    setDeleteTarget({ type: "file", id: file.id, name: file.name, mode: "permanent" })
                  }
                />
              ) : (
                <FileListView
                  files={files}
                  canWrite={canWrite}
                  canDelete={canDelete}
                  canShare={canShare}
                  onPreview={handlePreview}
                  onToggleStar={requestToggleStar}
                  onDownload={handleDownload}
                  onShare={(file) => setShareTarget({ type: "file", id: file.id, name: file.name })}
                  onRename={(file) => setRenameTarget({ type: "file", id: file.id, name: file.name })}
                  onTrash={(file) => setDeleteTarget({ type: "file", id: file.id, name: file.name, mode: "trash" })}
                  onDeletePermanently={(file) =>
                    setDeleteTarget({ type: "file", id: file.id, name: file.name, mode: "permanent" })
                  }
                />
              )}

              {items && items.pagination.total > files.length && limit < 200 && (
                <div className="flex justify-center pt-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setLimit((value) => Math.min(value + 100, 200))}
                  >
                    Load more
                  </Button>
                </div>
              )}
            </div>
          </>
        )}

        <NewFolderDialog open={newFolderOpen} onOpenChange={setNewFolderOpen} parentId={folderId} onCreated={refresh} />
        <RenameDialog
          target={renameTarget}
          onOpenChange={(open) => !open && setRenameTarget(null)}
          onRenamed={refresh}
        />
        <ShareDialog target={shareTarget} onOpenChange={(open) => !open && setShareTarget(null)} />
        <FilePreviewDialog
          target={
            previewTarget
              ? {
                  name: previewTarget.name,
                  contentType: previewTarget.content_type,
                  sizeBytes: previewTarget.size_bytes,
                }
              : null
          }
          onOpenChange={(open) => !open && setPreviewTarget(null)}
          privateFileId={previewTarget?.id}
          onDownload={previewTarget ? () => void handleDownload(previewTarget) : undefined}
        />
        <TrashSheet
          open={trashOpen}
          onOpenChange={setTrashOpen}
          ownerId={ownerId || null}
          readOnly={viewingOtherOwner}
          onChanged={refresh}
        />

        <ConfirmDialog
          open={Boolean(starTarget)}
          onOpenChange={(open) => {
            if (!open && !isStarring) {
              setStarTarget(null);
            }
          }}
          title={starTarget?.next ? "Add to starred?" : "Remove from starred?"}
          description={starDialogDescription(starTarget)}
          confirmLabel={starTarget?.next ? "Add to starred" : "Remove from starred"}
          isPending={isStarring}
          onConfirm={handleConfirmToggleStar}
        />

        <AlertDialog open={Boolean(deleteTarget)} onOpenChange={(open) => !open && setDeleteTarget(null)}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>
                {deleteTarget?.mode === "permanent" ? "Delete permanently?" : "Move to trash?"}
              </AlertDialogTitle>
              <AlertDialogDescription>{deleteDialogDescription(deleteTarget)}</AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel disabled={isDeleting}>Cancel</AlertDialogCancel>
              <AlertDialogAction
                variant={deleteTarget?.mode === "permanent" ? "destructive" : "default"}
                disabled={isDeleting}
                onClick={() => void handleDeleteConfirm()}
              >
                {isDeleting && <Spinner />}
                {deleteTarget?.mode === "permanent" ? "Delete permanently" : "Move to trash"}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </FileDropSurface>
  );
}
