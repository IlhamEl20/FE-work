"use client";

import { useEffect, useState } from "react";

import { CircleAlert, Download, FileQuestion } from "lucide-react";

import { DocxPreview, XlsxPreview } from "@/components/office-preview";
import { PdfPreview } from "@/components/pdf-preview";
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
import { Spinner } from "@/components/ui/spinner";
import { createFileManagerPreviewTicket, fetchFileManagerFileContent, resolveApiUrl } from "@/lib/api/file-manager";
import { fetchPublicShareFileContent, getPublicSharePreviewUrl } from "@/lib/api/public-share";

const MAX_PREVIEW_BYTES = 20 * 1024 * 1024;
const MAX_TEXT_BYTES = 1024 * 1024;

export interface FilePreviewTarget {
  id?: string;
  name: string;
  contentType: string;
  sizeBytes: number;
  downloadUrl?: string;
}

type PreviewKind = "image" | "pdf" | "text" | "audio" | "video" | "docx" | "xlsx" | "unsupported";
type PreviewStatus = "loading" | "ready" | "error" | "unsupported";

interface FilePreviewDialogProps {
  target: FilePreviewTarget | null;
  onOpenChange: (open: boolean) => void;
  privateFileId?: string;
  publicToken?: string;
  publicFileId?: string;
  onDownload?: () => void;
}

function extensionOf(name: string): string {
  return name.split(".").pop()?.toLowerCase() ?? "";
}

function getPreviewKind(contentType: string, name: string): PreviewKind {
  const type = contentType.toLowerCase();
  const extension = extensionOf(name);
  const audioExtensions = ["aac", "flac", "m4a", "mp3", "ogg", "opus", "wav"];
  const videoExtensions = ["m4v", "mkv", "mov", "mp4", "ogv", "webm"];

  if (type.startsWith("audio/") || audioExtensions.includes(extension)) {
    return "audio";
  }
  if (type.startsWith("video/") || videoExtensions.includes(extension)) {
    return "video";
  }
  if (type.includes("wordprocessingml.document") || extension === "docx") {
    return "docx";
  }
  if (type.includes("spreadsheetml.sheet") || extension === "xlsx") {
    return "xlsx";
  }
  if (type === "image/svg+xml" || extension === "svg") {
    return "unsupported";
  }
  if (type === "application/pdf" || extension === "pdf") {
    return "pdf";
  }
  if (type.startsWith("image/") || ["png", "jpg", "jpeg", "webp", "gif", "avif", "bmp"].includes(extension)) {
    return "image";
  }
  if (
    type.startsWith("text/") ||
    type === "application/json" ||
    ["txt", "csv", "json", "md", "log"].includes(extension)
  ) {
    return "text";
  }
  return "unsupported";
}

function previewMime(kind: PreviewKind, contentType: string, name: string): string {
  if (kind === "pdf") {
    return "application/pdf";
  }
  if (kind === "text") {
    return "text/plain";
  }
  if (contentType.startsWith("image/")) {
    return contentType;
  }
  const extension = extensionOf(name);
  const imageMimes: Record<string, string> = {
    png: "image/png",
    jpg: "image/jpeg",
    jpeg: "image/jpeg",
    webp: "image/webp",
    gif: "image/gif",
    avif: "image/avif",
    bmp: "image/bmp",
  };
  return imageMimes[extension] ?? "application/octet-stream";
}

function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) {
    return "0 B";
  }
  const units = ["B", "KB", "MB", "GB"];
  const exponent = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  const value = bytes / 1024 ** exponent;
  return `${value.toFixed(exponent === 0 || value >= 10 ? 0 : 1)} ${units[exponent]}`;
}

function UnsupportedNotice({ tooLarge }: { tooLarge: boolean }) {
  return (
    <div className="flex max-w-md flex-col items-center gap-3 py-10 text-center">
      <FileQuestion className="text-muted-foreground size-10" aria-hidden="true" />
      <div className="flex flex-col gap-1">
        <p className="font-medium">{tooLarge ? "File is too large to preview" : "Preview is not available"}</p>
        <p className="text-muted-foreground text-sm">
          {tooLarge
            ? "Preview is limited to 20 MB, or 1 MB for text files. Download the file to open it."
            : "This file type cannot be previewed here. Download the file to open it."}
        </p>
      </div>
    </div>
  );
}

function MediaNotice({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div className="flex max-w-md flex-col items-center gap-3 py-10 text-center">
      <CircleAlert className="text-muted-foreground size-10" aria-hidden="true" />
      <div className="flex flex-col gap-1">
        <p className="font-medium">Media preview is not available</p>
        <p className="text-muted-foreground text-sm">{message} Download the file to play it locally.</p>
      </div>
      {onRetry && (
        <Button type="button" variant="outline" onClick={onRetry}>
          Try again
        </Button>
      )}
    </div>
  );
}

export function FilePreviewDialog({
  target,
  onOpenChange,
  privateFileId,
  publicToken,
  publicFileId,
  onDownload,
}: FilePreviewDialogProps) {
  const [status, setStatus] = useState<PreviewStatus>("loading");
  const [objectUrl, setObjectUrl] = useState<string | null>(null);
  const [text, setText] = useState("");
  const [mediaUrl, setMediaUrl] = useState<string | null>(null);
  const [mediaError, setMediaError] = useState<string | null>(null);
  const [isVideoBuffering, setIsVideoBuffering] = useState(false);
  const [officeBuffer, setOfficeBuffer] = useState<ArrayBuffer | null>(null);
  const [pdfBuffer, setPdfBuffer] = useState<ArrayBuffer | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [retryKey, setRetryKey] = useState(0);

  const isOpen = Boolean(target);
  const targetName = target?.name ?? "";
  const targetType = target?.contentType ?? "";
  const targetSize = target?.sizeBytes ?? 0;
  const kind = getPreviewKind(targetType, targetName);
  const sizeLimited = kind === "image" || kind === "pdf" || kind === "docx" || kind === "xlsx";
  const tooLarge = (sizeLimited && targetSize > MAX_PREVIEW_BYTES) || (kind === "text" && targetSize > MAX_TEXT_BYTES);

  useEffect(() => {
    if (!isOpen) {
      return;
    }
    // Read the counter so the effect reruns after a failed preview.
    void retryKey;
    if (kind === "unsupported" || tooLarge) {
      setStatus("unsupported");
      setError(null);
      setObjectUrl(null);
      setText("");
      setMediaUrl(null);
      setMediaError(null);
      setOfficeBuffer(null);
      setPdfBuffer(null);
      setIsVideoBuffering(false);
      return;
    }

    const controller = new AbortController();
    let createdUrl: string | null = null;
    setStatus("loading");
    setError(null);
    setObjectUrl(null);
    setText("");
    setMediaUrl(null);
    setMediaError(null);
    setOfficeBuffer(null);
    setPdfBuffer(null);
    setIsVideoBuffering(false);

    const load = async () => {
      try {
        if (kind === "audio" || kind === "video") {
          let url: string;
          if (privateFileId) {
            const ticket = await createFileManagerPreviewTicket(privateFileId, controller.signal);
            url = resolveApiUrl(ticket.preview_url);
          } else if (publicToken) {
            url = resolveApiUrl(getPublicSharePreviewUrl(publicToken, publicFileId));
          } else {
            throw new Error("Preview source is not configured.");
          }
          if (controller.signal.aborted) {
            return;
          }
          setMediaUrl(url);
          setStatus("ready");
          return;
        }

        let buffer: ArrayBuffer;
        if (privateFileId) {
          buffer = await fetchFileManagerFileContent(privateFileId, controller.signal);
        } else if (publicToken) {
          buffer = await fetchPublicShareFileContent(publicToken, publicFileId, controller.signal);
        } else {
          throw new Error("Preview source is not configured.");
        }

        if (controller.signal.aborted) {
          return;
        }

        if (kind === "text") {
          setText(new TextDecoder().decode(buffer));
        } else if (kind === "docx" || kind === "xlsx") {
          setOfficeBuffer(buffer);
        } else if (kind === "pdf") {
          setPdfBuffer(buffer);
        } else {
          const blob = new Blob([buffer], { type: previewMime(kind, targetType, targetName) });
          createdUrl = URL.createObjectURL(blob);
          setObjectUrl(createdUrl);
        }
        setStatus("ready");
      } catch (cause) {
        if (controller.signal.aborted) {
          return;
        }
        setError(cause instanceof Error ? cause.message : "Unable to load preview.");
        setStatus("error");
      }
    };

    void load();

    return () => {
      controller.abort();
      if (createdUrl) {
        URL.revokeObjectURL(createdUrl);
      }
      setObjectUrl(null);
      setPdfBuffer(null);
    };
  }, [isOpen, retryKey, kind, tooLarge, privateFileId, publicToken, publicFileId, targetName, targetType]);

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[calc(100dvh-1rem)] w-[calc(100%-1rem)] max-w-[calc(100%-1rem)] flex-col overflow-hidden sm:max-w-4xl">
        <DialogHeader className="shrink-0 pr-8">
          <DialogTitle className="truncate">{targetName || "Preview"}</DialogTitle>
          <DialogDescription className="break-words">
            {formatFileSize(targetSize)}
            {targetType ? ` · ${targetType}` : ""}
          </DialogDescription>
        </DialogHeader>

        <div
          className={`bg-muted/30 flex min-h-0 flex-1 items-center justify-center overflow-hidden rounded-lg ${
            kind === "pdf" && status === "ready" ? "" : "border p-2 sm:p-3"
          }`}
        >
          {status === "loading" ? (
            <div className="flex flex-col items-center gap-2 py-10" role="status">
              <Spinner className="text-muted-foreground size-6" />
              <span className="text-muted-foreground text-sm">Loading preview...</span>
            </div>
          ) : status === "error" ? (
            <div className="flex w-full max-w-md flex-col gap-3">
              <Alert variant="destructive">
                <CircleAlert />
                <AlertTitle>Preview failed</AlertTitle>
                <AlertDescription>{error ?? "Unable to load this file."}</AlertDescription>
              </Alert>
              <Button type="button" variant="outline" onClick={() => setRetryKey((value) => value + 1)}>
                Try again
              </Button>
            </div>
          ) : status === "unsupported" ? (
            <UnsupportedNotice tooLarge={tooLarge} />
          ) : kind === "image" && objectUrl ? (
            // biome-ignore lint/performance/noImgElement: blob previews are local and not optimizable by next/image.
            <img
              src={objectUrl}
              alt={targetName}
              className="mx-auto max-h-[60dvh] max-w-full object-contain sm:max-h-[65dvh]"
            />
          ) : kind === "pdf" && pdfBuffer ? (
            <PdfPreview buffer={pdfBuffer} fileName={targetName} />
          ) : kind === "text" ? (
            <pre className="max-h-[60dvh] w-full overflow-auto rounded-md border p-3 text-left text-sm break-words whitespace-pre-wrap sm:max-h-[65dvh] sm:p-4">
              {text}
            </pre>
          ) : kind === "audio" ? (
            mediaError ? (
              <MediaNotice
                message={mediaError}
                onRetry={() => {
                  setMediaError(null);
                  setRetryKey((value) => value + 1);
                }}
              />
            ) : mediaUrl ? (
              <div className="flex w-full max-w-xl flex-col items-center gap-3 py-6">
                <p className="text-muted-foreground max-w-full truncate text-sm">{targetName}</p>
                {/* biome-ignore lint/a11y/useMediaCaption: uploaded media has no caption track. */}
                <audio
                  controls
                  preload="metadata"
                  src={mediaUrl}
                  onError={() => setMediaError("This audio format is not supported by your browser.")}
                  className="w-full"
                />
              </div>
            ) : (
              <UnsupportedNotice tooLarge={false} />
            )
          ) : kind === "video" ? (
            mediaError ? (
              <MediaNotice
                message={mediaError}
                onRetry={() => {
                  setMediaError(null);
                  setRetryKey((value) => value + 1);
                }}
              />
            ) : mediaUrl ? (
              <div className="relative w-full">
                {/* biome-ignore lint/a11y/useMediaCaption: uploaded media has no caption track. */}
                <video
                  controls
                  playsInline
                  preload="auto"
                  src={mediaUrl}
                  onCanPlay={() => setIsVideoBuffering(false)}
                  onPlaying={() => setIsVideoBuffering(false)}
                  onWaiting={() => setIsVideoBuffering(true)}
                  onSeeking={() => setIsVideoBuffering(true)}
                  onSeeked={() => setIsVideoBuffering(false)}
                  onStalled={() => setIsVideoBuffering(true)}
                  onError={() => setMediaError("This video format is not supported by your browser.")}
                  className="max-h-[55dvh] w-full rounded-md border bg-black object-contain sm:max-h-[62dvh]"
                />
                {isVideoBuffering && (
                  <div className="pointer-events-none absolute inset-x-0 top-3 flex justify-center">
                    <div className="bg-background/90 text-foreground ring-border/60 flex items-center gap-2 rounded-full px-3 py-1.5 text-xs shadow-sm ring-1 backdrop-blur">
                      <Spinner className="size-3.5" />
                      Buffering...
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <UnsupportedNotice tooLarge={false} />
            )
          ) : kind === "docx" ? (
            officeBuffer ? (
              <DocxPreview buffer={officeBuffer} />
            ) : (
              <UnsupportedNotice tooLarge={false} />
            )
          ) : kind === "xlsx" ? (
            officeBuffer ? (
              <XlsxPreview buffer={officeBuffer} />
            ) : (
              <UnsupportedNotice tooLarge={false} />
            )
          ) : (
            <UnsupportedNotice tooLarge={false} />
          )}
        </div>

        <DialogFooter className="shrink-0">
          {onDownload && (
            <Button type="button" variant="outline" onClick={onDownload}>
              <Download data-icon="inline-start" />
              Download
            </Button>
          )}
          <Button type="button" onClick={() => onOpenChange(false)}>
            Close
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
