import { useEffect, useState } from "react";

import { cn } from "cn";
import { Clock, Folder, MoreVertical, Pencil, Share2, Trash2, Upload } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import type { FileManagerFolder } from "@/lib/api/file-manager";

import { formatBytes, formatRelativeDate } from "./data";
import { filesFromDataTransfer, hasDraggedFiles } from "./drop-utils";

interface FoldersSectionProps {
  folders: FileManagerFolder[];
  canWrite: boolean;
  canDelete: boolean;
  canShare: boolean;
  onOpen: (folder: FileManagerFolder) => void;
  onShare: (folder: FileManagerFolder) => void;
  onRename: (folder: FileManagerFolder) => void;
  onTrash: (folder: FileManagerFolder) => void;
  onDropFiles?: (folder: FileManagerFolder, files: File[]) => void;
}

export function FoldersSection({
  folders,
  canWrite,
  canDelete,
  canShare,
  onOpen,
  onShare,
  onRename,
  onTrash,
  onDropFiles,
}: FoldersSectionProps) {
  const [dropTargetId, setDropTargetId] = useState<string | null>(null);

  useEffect(() => {
    const resetDropTarget = () => setDropTargetId(null);
    window.addEventListener("dragend", resetDropTarget);
    window.addEventListener("drop", resetDropTarget);
    return () => {
      window.removeEventListener("dragend", resetDropTarget);
      window.removeEventListener("drop", resetDropTarget);
    };
  }, []);

  return (
    <section className="flex flex-col gap-2" aria-labelledby="folders-heading">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-medium" id="folders-heading">
          Folders
        </h2>
        <span className="text-muted-foreground text-sm">{folders.length} folders</span>
      </div>
      {folders.length > 0 ? (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {folders.map((folder) => (
            <Card
              key={folder.id}
              size="sm"
              className={cn(
                "relative transition-shadow",
                dropTargetId === folder.id && "ring-primary ring-2 ring-offset-2 ring-offset-background",
              )}
              onDragEnter={(event) => {
                if (!canWrite || !onDropFiles || !hasDraggedFiles(event.dataTransfer)) {
                  return;
                }
                event.preventDefault();
                setDropTargetId(folder.id);
              }}
              onDragOver={(event) => {
                if (!canWrite || !onDropFiles || !hasDraggedFiles(event.dataTransfer)) {
                  return;
                }
                event.preventDefault();
                event.dataTransfer.dropEffect = "copy";
              }}
              onDragLeave={(event) => {
                if (!canWrite) {
                  return;
                }
                const relatedTarget = event.relatedTarget as Node | null;
                if (relatedTarget && event.currentTarget.contains(relatedTarget)) {
                  return;
                }
                setDropTargetId((current) => (current === folder.id ? null : current));
              }}
              onDrop={(event) => {
                if (!canWrite || !onDropFiles || !hasDraggedFiles(event.dataTransfer)) {
                  return;
                }
                event.preventDefault();
                setDropTargetId(null);
                const files = filesFromDataTransfer(event.dataTransfer);
                if (files.length > 0) {
                  onDropFiles(folder, files);
                }
              }}
            >
              <CardHeader>
                <div className="flex min-w-0 items-center gap-2">
                  <div className="bg-muted text-muted-foreground flex size-9 shrink-0 items-center justify-center rounded-lg">
                    <Folder className="size-4.5" aria-hidden="true" />
                  </div>
                  <div className="flex min-w-0 flex-col gap-1">
                    <CardTitle className="truncate leading-none">
                      <button
                        type="button"
                        className="focus-visible:ring-ring max-w-full truncate text-left hover:underline focus-visible:ring-2 focus-visible:outline-none"
                        onClick={() => onOpen(folder)}
                      >
                        {folder.name}
                      </button>
                    </CardTitle>
                    <CardDescription className="text-xs">{folder.file_count} files</CardDescription>
                  </div>
                </div>
                <CardAction>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="icon-sm" aria-label={`Actions for ${folder.name}`}>
                        <MoreVertical />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="w-48">
                      <DropdownMenuGroup>
                        <DropdownMenuItem onSelect={() => onOpen(folder)}>Open folder</DropdownMenuItem>
                        {canShare && (
                          <DropdownMenuItem onSelect={() => onShare(folder)}>
                            <Share2 />
                            Share link
                          </DropdownMenuItem>
                        )}
                        {canWrite && (
                          <DropdownMenuItem onSelect={() => onRename(folder)}>
                            <Pencil />
                            Rename
                          </DropdownMenuItem>
                        )}
                      </DropdownMenuGroup>
                      {canDelete && (
                        <>
                          <DropdownMenuSeparator />
                          <DropdownMenuGroup>
                            <DropdownMenuItem variant="destructive" onSelect={() => onTrash(folder)}>
                              <Trash2 />
                              Move to trash
                            </DropdownMenuItem>
                          </DropdownMenuGroup>
                        </>
                      )}
                    </DropdownMenuContent>
                  </DropdownMenu>
                </CardAction>
              </CardHeader>
              <CardContent className="text-muted-foreground flex items-center justify-between gap-3 text-xs">
                <div className="flex items-center gap-1.5">
                  <Clock className="size-3.5" aria-hidden="true" />
                  <span>Updated {formatRelativeDate(folder.updated_at)}</span>
                </div>
                <span>{formatBytes(folder.total_size_bytes)}</span>
              </CardContent>
              {dropTargetId === folder.id && (
                <div className="bg-background/85 pointer-events-none absolute inset-0 z-10 flex flex-col items-center justify-center gap-2 rounded-xl px-3 text-center text-sm font-medium">
                  <Upload className="text-primary size-5" aria-hidden="true" />
                  <span className="max-w-full truncate">Drop into {folder.name}</span>
                </div>
              )}
            </Card>
          ))}
        </div>
      ) : (
        <Empty className="min-h-32">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <Folder />
            </EmptyMedia>
            <EmptyTitle>No folders yet</EmptyTitle>
            <EmptyDescription>Create a folder to organize your files.</EmptyDescription>
          </EmptyHeader>
        </Empty>
      )}
    </section>
  );
}
