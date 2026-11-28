import { cn } from "cn";
import { Star } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { FileManagerFile } from "@/lib/api/file-manager";

import { fileIcons, fileKindFromName, fileKindLabels, formatBytes, formatRelativeDate } from "./data";
import { FileActions } from "./file-actions";

interface FileGridViewProps {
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
}

export function FileGridView({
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
}: FileGridViewProps) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {files.map((file) => {
        const kind = fileKindFromName(file.name, file.content_type);
        const FileIcon = fileIcons[kind];

        return (
          <Card key={file.id} size="sm" className="group/file">
            <CardContent>
              <div className="bg-muted/50 relative flex h-36 items-center justify-center rounded-lg">
                <FileIcon className="text-muted-foreground size-12" aria-hidden="true" />
                {canWrite && (
                  <Button
                    variant="secondary"
                    size="icon-sm"
                    className={cn(
                      "absolute top-2 right-2 opacity-0 group-hover/file:opacity-100 focus-visible:opacity-100",
                      file.starred && "opacity-100",
                    )}
                    aria-label={file.starred ? `Unstar ${file.name}` : `Star ${file.name}`}
                    onClick={() => onToggleStar(file)}
                  >
                    <Star className={cn(file.starred && "fill-current")} />
                  </Button>
                )}
                <div className="text-muted-foreground absolute inset-x-3 bottom-3 flex items-center justify-between gap-3 text-xs">
                  <span>{fileKindLabels[kind]}</span>
                  <span>{formatBytes(file.size_bytes)}</span>
                </div>
              </div>
            </CardContent>
            <CardHeader>
              <CardTitle className="truncate">
                <button
                  type="button"
                  className="focus-visible:ring-ring max-w-full truncate text-left hover:underline focus-visible:ring-2 focus-visible:outline-none"
                  onClick={() => onPreview(file)}
                >
                  {file.name}
                </button>
              </CardTitle>
              <CardDescription className="truncate">
                Modified {formatRelativeDate(file.updated_at)} by {file.owner ?? "You"}
              </CardDescription>
              <CardAction>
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
                />
              </CardAction>
            </CardHeader>
          </Card>
        );
      })}
    </div>
  );
}
