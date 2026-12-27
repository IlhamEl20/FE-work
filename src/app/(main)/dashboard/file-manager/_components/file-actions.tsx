import { CircleX, Download, Eye, MoreVertical, Pencil, Share2, Star, Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { FileManagerFile } from "@/lib/api/file-manager";

interface FileActionsProps {
  file: FileManagerFile;
  canWrite: boolean;
  canDelete: boolean;
  canShare: boolean;
  onPreview: () => void;
  onToggleStar: () => void;
  onDownload: () => void;
  onShare: () => void;
  onRename: () => void;
  onTrash: () => void;
  onDeletePermanently: () => void;
}

export function FileActions({
  file,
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
}: FileActionsProps) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon-sm" aria-label={`Actions for ${file.name}`}>
          <MoreVertical />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent className="w-52" align="end">
        <DropdownMenuGroup>
          <DropdownMenuItem onSelect={onPreview}>
            <Eye />
            Preview
          </DropdownMenuItem>
          {canWrite && (
            <DropdownMenuItem onSelect={onToggleStar}>
              <Star />
              {file.starred ? "Remove from starred" : "Add to starred"}
            </DropdownMenuItem>
          )}
          <DropdownMenuItem onSelect={onDownload}>
            <Download />
            Download
          </DropdownMenuItem>
          {canShare && (
            <DropdownMenuItem onSelect={onShare}>
              <Share2 />
              Share link
            </DropdownMenuItem>
          )}
          {canWrite && (
            <DropdownMenuItem onSelect={onRename}>
              <Pencil />
              Rename
            </DropdownMenuItem>
          )}
        </DropdownMenuGroup>
        {canDelete && (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuGroup>
              <DropdownMenuItem variant="destructive" onSelect={onTrash}>
                <Trash2 />
                Move to trash
              </DropdownMenuItem>
              <DropdownMenuItem variant="destructive" onSelect={onDeletePermanently}>
                <CircleX />
                Delete permanently
              </DropdownMenuItem>
            </DropdownMenuGroup>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
