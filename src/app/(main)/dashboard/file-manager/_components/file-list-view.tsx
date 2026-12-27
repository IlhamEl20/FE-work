import { cn } from "cn";
import { Star } from "lucide-react";

import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import type { FileManagerFile } from "@/lib/api/file-manager";

import { fileIcons, fileKindFromName, fileKindStyles, formatBytes, formatRelativeDate, initialsFromName } from "./data";
import { FileActions } from "./file-actions";

interface FileListViewProps {
  files: FileManagerFile[];
  canWrite: boolean;
  canDelete: boolean;
  canShare: boolean;
  onPreview: (file: FileManagerFile) => void;
  onToggleStar: (file: FileManagerFile) => void;
  onDownload: (file: FileManagerFile) => void;
  onShare: (file: FileManagerFile) => void;
  onRename: (file: FileManagerFile) => void;
  onTrash: (file: FileManagerFile) => void;
  onDeletePermanently: (file: FileManagerFile) => void;
}

export function FileListView({
  files,
  canWrite,
  canDelete,
  canShare,
  onPreview,
  onToggleStar,
  onDownload,
  onShare,
  onRename,
  onTrash,
  onDeletePermanently,
}: FileListViewProps) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead className="pl-0">Name</TableHead>
          <TableHead className="hidden md:table-cell">Owner</TableHead>
          <TableHead className="hidden lg:table-cell">Modified</TableHead>
          <TableHead className="hidden sm:table-cell">Size</TableHead>
          <TableHead className="w-20">
            <span className="sr-only">Actions</span>
          </TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {files.map((file) => {
          const kind = fileKindFromName(file.name, file.content_type);
          const FileIcon = fileIcons[kind];
          const style = fileKindStyles[kind];
          const owner = file.owner ?? "You";

          return (
            <TableRow key={file.id}>
              <TableCell className="pl-0">
                <div className="flex min-w-0 items-center gap-3">
                  <span className={cn("flex size-8 shrink-0 items-center justify-center rounded-lg", style.surface)}>
                    <FileIcon className={cn("size-4", style.icon)} aria-hidden="true" />
                  </span>
                  <Button
                    variant="link"
                    size="sm"
                    className="h-auto max-w-72 justify-start px-0"
                    onClick={() => onPreview(file)}
                  >
                    <span className="truncate">{file.name}</span>
                  </Button>
                  {file.shared && (
                    <Badge variant="outline" className="hidden xl:inline-flex">
                      Shared
                    </Badge>
                  )}
                </div>
              </TableCell>
              <TableCell className="hidden md:table-cell">
                <div className="flex items-center gap-2">
                  <Avatar size="sm">
                    <AvatarFallback>{initialsFromName(owner)}</AvatarFallback>
                  </Avatar>
                  <span>{owner}</span>
                </div>
              </TableCell>
              <TableCell className="text-muted-foreground hidden lg:table-cell">
                {formatRelativeDate(file.updated_at)}
              </TableCell>
              <TableCell className="text-muted-foreground hidden sm:table-cell">
                {formatBytes(file.size_bytes)}
              </TableCell>
              <TableCell>
                <div className="flex items-center justify-end">
                  {canWrite && (
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      aria-label={file.starred ? `Unstar ${file.name}` : `Star ${file.name}`}
                      onClick={() => onToggleStar(file)}
                    >
                      <Star className={cn(file.starred && "fill-current")} />
                    </Button>
                  )}
                  <FileActions
                    file={file}
                    canWrite={canWrite}
                    canDelete={canDelete}
                    canShare={canShare}
                    onPreview={() => onPreview(file)}
                    onToggleStar={() => onToggleStar(file)}
                    onDownload={() => onDownload(file)}
                    onShare={() => onShare(file)}
                    onRename={() => onRename(file)}
                    onTrash={() => onTrash(file)}
                    onDeletePermanently={() => onDeletePermanently(file)}
                  />
                </div>
              </TableCell>
            </TableRow>
          );
        })}
      </TableBody>
    </Table>
  );
}
