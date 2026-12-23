"use client";

import { Fragment, useEffect, useRef, useState } from "react";

import Link from "next/link";

import { cn } from "cn";
import { format } from "date-fns";
import { CircleAlert, Download, Eye, Folder, Lock, Upload } from "lucide-react";

import {
  fileIcons,
  fileKindFromName,
  fileKindStyles,
  formatBytes,
  formatRelativeDate,
  formatTransferRate,
} from "@/app/(main)/dashboard/file-manager/_components/data";
import { CapWidget } from "@/components/cap-widget";
import { FilePreviewDialog, type FilePreviewTarget } from "@/components/file-preview-dialog";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import { APP_CONFIG } from "@/config/app-config";
import {
  type FileManagerFile,
  type PublicShareData,
  type PublicShareFile,
  type PublicShareFolder,
  resolveApiUrl,
} from "@/lib/api/file-manager";
import { getPublicShare, PublicShareError, unlockPublicShare, uploadPublicShareFile } from "@/lib/api/public-share";

interface PublicShareViewProps {
  token: string;
  capEndpoint: string | null;
}

export function PublicShareView({ token, capEndpoint }: PublicShareViewProps) {
  const [data, setData] = useState<PublicShareData | null>(null);
  const [parentId, setParentId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [needsPassword, setNeedsPassword] = useState(false);
  const [password, setPassword] = useState("");
  const [unlockError, setUnlockError] = useState<string | null>(null);
  const [isUnlocking, setIsUnlocking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [retryKey, setRetryKey] = useState(0);
  const [previewTarget, setPreviewTarget] = useState<FilePreviewTarget | null>(null);
  const [capToken, setCapToken] = useState<string | null>(null);
  const [capResetKey, setCapResetKey] = useState(0);

  useEffect(() => {
    // Read the counter so the effect reruns after an unlock or retry.
    void retryKey;
    let cancelled = false;
    const controller = new AbortController();
    setIsLoading(true);
    setError(null);
    setNotFound(false);

    getPublicShare(token, parentId, controller.signal)
      .then((result) => {
        if (cancelled) {
          return;
        }
        setData(result);
        setNeedsPassword(false);
      })
      .catch((cause) => {
        if (cancelled) {
          return;
        }
        if (cause instanceof PublicShareError && cause.code === "SHARE_PASSWORD_REQUIRED") {
          setNeedsPassword(true);
          setData(null);
          return;
        }
        if (cause instanceof PublicShareError && cause.status === 404) {
          setNotFound(true);
          setData(null);
          return;
        }
        setError(cause instanceof PublicShareError ? cause.message : "Unable to load this share link.");
        setData(null);
      })
      .finally(() => {
        if (!cancelled) {
          setIsLoading(false);
        }
      });

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [token, parentId, retryKey]);

  const triggerDirectDownload = (url: string) => {
    const anchor = document.createElement("a");
    anchor.href = resolveApiUrl(url);
    anchor.rel = "noreferrer";
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
  };

  const handlePreviewDownload = () => {
    if (previewTarget?.downloadUrl) {
      triggerDirectDownload(previewTarget.downloadUrl);
    }
  };

  const resetCaptcha = () => {
    setCapToken(null);
    setCapResetKey((value) => value + 1);
  };

  const handleUnlock = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!capEndpoint) {
      setUnlockError("CAPTCHA belum dikonfigurasi. Hubungi pemilik share link.");
      return;
    }
    if (!capToken) {
      setUnlockError("Selesaikan CAPTCHA sebelum membuka share link.");
      return;
    }
    setUnlockError(null);
    setIsUnlocking(true);
    try {
      await unlockPublicShare(token, password, capToken);
      setPassword("");
      setCapToken(null);
      setCapResetKey((value) => value + 1);
      setRetryKey((value) => value + 1);
    } catch (cause) {
      setUnlockError(cause instanceof PublicShareError ? cause.message : "Unable to unlock this share link.");
      resetCaptcha();
    } finally {
      setIsUnlocking(false);
    }
  };

  return (
    <div className="bg-background min-h-dvh">
      <header className="border-b">
        <div className="mx-auto flex h-14 max-w-5xl items-center justify-between px-4 sm:px-6">
          <Link href="/" className="flex items-center gap-2">
            <span className="bg-primary text-primary-foreground flex size-7 items-center justify-center rounded-md text-xs font-semibold">
              IW
            </span>
            <span className="font-semibold">{APP_CONFIG.name}</span>
          </Link>
          <span className="text-muted-foreground text-sm">Shared files</span>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-5xl flex-col gap-6 px-4 py-8 sm:px-6">
        {isLoading ? (
          <div className="flex flex-col gap-4">
            <Skeleton className="h-10 w-64" />
            <Skeleton className="h-4 w-48" />
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {["item-1", "item-2", "item-3", "item-4", "item-5", "item-6"].map((key) => (
                <Skeleton key={key} className="h-24 w-full" />
              ))}
            </div>
          </div>
        ) : notFound ? (
          <UnavailableState
            title="This share link is unavailable"
            description="The link may have expired, been revoked, or the shared item no longer exists."
          />
        ) : needsPassword ? (
          <div className="mx-auto flex w-full max-w-sm flex-col gap-6 py-10">
            <div className="flex flex-col items-center gap-3 text-center">
              <div className="bg-muted flex size-12 items-center justify-center rounded-full">
                <Lock className="size-6" aria-hidden="true" />
              </div>
              <div className="flex flex-col gap-1">
                <h1 className="text-2xl font-semibold">Password required</h1>
                <p className="text-muted-foreground text-sm">Enter the password to view this shared item.</p>
              </div>
            </div>
            <form className="flex flex-col gap-4" onSubmit={handleUnlock}>
              {unlockError && (
                <Alert variant="destructive">
                  <CircleAlert />
                  <AlertTitle>Could not unlock</AlertTitle>
                  <AlertDescription>{unlockError}</AlertDescription>
                </Alert>
              )}
              <FieldGroup>
                <Field>
                  <FieldLabel htmlFor="public-share-password">Password</FieldLabel>
                  <Input
                    id="public-share-password"
                    type="password"
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    autoComplete="current-password"
                    autoFocus
                  />
                </Field>
              </FieldGroup>
              {capEndpoint ? (
                <CapWidget key={capResetKey} endpoint={capEndpoint} onToken={setCapToken} />
              ) : (
                <Alert variant="destructive">
                  <CircleAlert />
                  <AlertTitle>CAPTCHA belum dikonfigurasi</AlertTitle>
                  <AlertDescription>Set CAP_URL dan CAP_SITE_KEY pada build frontend.</AlertDescription>
                </Alert>
              )}
              <Button type="submit" disabled={isUnlocking || !capEndpoint || !capToken}>
                {isUnlocking && <Spinner />}
                Unlock
              </Button>
            </form>
          </div>
        ) : error ? (
          <UnavailableState
            title="Could not load this share"
            description={error}
            onRetry={() => setRetryKey((value) => value + 1)}
          />
        ) : data?.type === "file" ? (
          <PublicFileCard data={data} token={token} onPreview={setPreviewTarget} />
        ) : data?.type === "folder" ? (
          <PublicFolderView
            data={data}
            token={token}
            parentId={parentId}
            onOpenFolder={setParentId}
            onNavigate={setParentId}
            onPreview={setPreviewTarget}
            onUploaded={() => setRetryKey((value) => value + 1)}
            onPasswordRequired={() => {
              setNeedsPassword(true);
              setData(null);
            }}
          />
        ) : (
          <UnavailableState
            title="This share link is unavailable"
            description="The link may have expired, been revoked, or the shared item no longer exists."
          />
        )}
      </main>

      <FilePreviewDialog
        target={previewTarget}
        onOpenChange={(open) => !open && setPreviewTarget(null)}
        publicToken={token}
        publicFileId={previewTarget?.id}
        onDownload={previewTarget?.downloadUrl ? handlePreviewDownload : undefined}
      />
    </div>
  );
}

function UnavailableState({
  title,
  description,
  onRetry,
}: {
  title: string;
  description: string;
  onRetry?: () => void;
}) {
  return (
    <div className="mx-auto flex max-w-md flex-col items-center gap-4 py-20 text-center">
      <Lock className="text-muted-foreground size-12" aria-hidden="true" />
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold">{title}</h1>
        <p className="text-muted-foreground text-sm">{description}</p>
      </div>
      {onRetry && (
        <Button type="button" variant="outline" onClick={onRetry}>
          Try again
        </Button>
      )}
    </div>
  );
}

function PublicFileCard({
  data,
  token,
  onPreview,
}: {
  data: PublicShareFile;
  token: string;
  onPreview: (target: FilePreviewTarget) => void;
}) {
  const kind = fileKindFromName(data.name, data.content_type);
  const FileIcon = fileIcons[kind];
  const style = fileKindStyles[kind];
  const downloadUrl = data.download_url ? data.download_url : `/api/v1/public/shares/${token}/download`;

  return (
    <Card className="mx-auto w-full max-w-xl">
      <CardHeader>
        <div className="flex items-center gap-3">
          <div className={cn("flex size-12 shrink-0 items-center justify-center rounded-xl", style.surface)}>
            <FileIcon className={cn("size-6", style.icon)} aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <CardTitle className="truncate">{data.name}</CardTitle>
            <CardDescription>Shared by {data.owner}</CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent className="text-muted-foreground flex flex-wrap gap-x-6 gap-y-2 text-sm">
        <span>{formatBytes(data.size_bytes)}</span>
        {data.expires_at && <span>Link expires {format(new Date(data.expires_at), "MMM d, yyyy")}</span>}
      </CardContent>
      <CardFooter className="flex flex-wrap gap-2">
        <Button
          type="button"
          variant="outline"
          onClick={() =>
            onPreview({
              name: data.name,
              contentType: data.content_type,
              sizeBytes: data.size_bytes,
              downloadUrl,
            })
          }
        >
          <Eye data-icon="inline-start" />
          Preview
        </Button>
        <Button asChild>
          <a href={resolveApiUrl(downloadUrl)} rel="noreferrer">
            <Download data-icon="inline-start" />
            Download file
          </a>
        </Button>
      </CardFooter>
    </Card>
  );
}

function PublicFolderView({
  data,
  token,
  parentId,
  onOpenFolder,
  onNavigate,
  onPreview,
  onUploaded,
  onPasswordRequired,
}: {
  data: PublicShareFolder;
  token: string;
  parentId: string | null;
  onOpenFolder: (id: string) => void;
  onNavigate: (id: string | null) => void;
  onPreview: (target: FilePreviewTarget) => void;
  onUploaded: () => void;
  onPasswordRequired: () => void;
}) {
  const breadcrumb = data.breadcrumb ?? [];
  const folders = data.folders ?? [];
  const files = data.files ?? [];
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [uploadingName, setUploadingName] = useState<string | null>(null);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadSpeed, setUploadSpeed] = useState(0);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const handleUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file || uploadingName) {
      return;
    }
    setUploadError(null);
    setUploadingName(file.name);
    setUploadProgress(0);
    setUploadSpeed(0);
    try {
      await uploadPublicShareFile(token, file, parentId, (progress) => {
        setUploadProgress(progress.percent);
        setUploadSpeed(progress.bytesPerSecond);
      });
      onUploaded();
    } catch (cause) {
      if (cause instanceof PublicShareError && cause.code === "SHARE_PASSWORD_REQUIRED") {
        onPasswordRequired();
        return;
      }
      setUploadError(cause instanceof PublicShareError ? cause.message : "Upload failed. Try again.");
    } finally {
      setUploadingName(null);
      setUploadProgress(0);
      setUploadSpeed(0);
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex flex-col gap-1">
          <h1 className="text-3xl font-semibold tracking-tight">{data.name}</h1>
          <p className="text-muted-foreground text-sm">
            Shared by {data.owner}
            {data.expires_at ? ` A� Link expires ${format(new Date(data.expires_at), "MMM d, yyyy")}` : ""}
          </p>
        </div>
        {data.allow_upload && (
          <div className="flex flex-col items-end gap-1">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={uploadingName !== null}
              onClick={() => fileInputRef.current?.click()}
            >
              {uploadingName ? <Spinner /> : <Upload data-icon="inline-start" />}
              Upload file
            </Button>
            <span className="text-muted-foreground text-xs">
              Max {data.upload_max_mb ?? 10} MB per file · {data.upload_total_mb ?? 100} MB total
            </span>
          </div>
        )}
      </div>

      <input ref={fileInputRef} type="file" className="hidden" onChange={(event) => void handleUpload(event)} />

      {uploadingName && (
        <div className="flex flex-col gap-1 rounded-lg border p-3">
          <div className="flex items-center justify-between gap-3 text-sm">
            <span className="truncate">Uploading {uploadingName}</span>
            <span className="text-muted-foreground tabular-nums">
              {uploadProgress}% | {formatTransferRate(uploadSpeed)}
            </span>
          </div>
          <Progress value={uploadProgress} aria-label={`Upload progress for ${uploadingName}`} />
        </div>
      )}

      {uploadError && (
        <Alert variant="destructive">
          <CircleAlert />
          <AlertTitle>Upload failed</AlertTitle>
          <AlertDescription>{uploadError}</AlertDescription>
        </Alert>
      )}

      {breadcrumb.length > 0 && (
        <Breadcrumb>
          <BreadcrumbList>
            {breadcrumb.map((crumb, index) => (
              <Fragment key={crumb.id ?? "root"}>
                {index > 0 && <BreadcrumbSeparator />}
                <BreadcrumbItem>
                  {index === breadcrumb.length - 1 ? (
                    <BreadcrumbPage>{crumb.name}</BreadcrumbPage>
                  ) : (
                    <BreadcrumbLink asChild>
                      <button type="button" onClick={() => onNavigate(crumb.id)}>
                        {crumb.name}
                      </button>
                    </BreadcrumbLink>
                  )}
                </BreadcrumbItem>
              </Fragment>
            ))}
          </BreadcrumbList>
        </Breadcrumb>
      )}

      {folders.length > 0 && (
        <section className="flex flex-col gap-2" aria-labelledby="shared-folders">
          <h2 className="text-lg font-medium" id="shared-folders">
            Folders
          </h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {folders.map((folder) => (
              <button
                key={folder.id}
                type="button"
                className="border-border/70 bg-background hover:bg-muted/50 focus-visible:ring-ring flex items-center gap-3 rounded-xl border p-4 text-left transition-colors focus-visible:ring-2 focus-visible:outline-none"
                onClick={() => onOpenFolder(folder.id)}
              >
                <div className="bg-muted text-muted-foreground flex size-10 shrink-0 items-center justify-center rounded-lg">
                  <Folder className="size-5" aria-hidden="true" />
                </div>
                <div className="min-w-0 flex-1">
                  <span className="block truncate font-medium">{folder.name}</span>
                  <span className="text-muted-foreground block text-xs">
                    {folder.file_count} files · {formatBytes(folder.total_size_bytes)}
                  </span>
                </div>
              </button>
            ))}
          </div>
        </section>
      )}

      <section className="flex flex-col gap-2" aria-labelledby="shared-files">
        <h2 className="text-lg font-medium" id="shared-files">
          Files
        </h2>
        {files.length === 0 ? (
          <Empty className="min-h-40">
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <Folder />
              </EmptyMedia>
              <EmptyTitle>No files here</EmptyTitle>
              <EmptyDescription>This shared folder does not contain files at this level.</EmptyDescription>
            </EmptyHeader>
          </Empty>
        ) : (
          <ul className="divide-border/70 divide-y rounded-xl border">
            {files.map((file) => (
              <PublicFileRow key={file.id} file={file} token={token} onPreview={onPreview} />
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

function PublicFileRow({
  file,
  token,
  onPreview,
}: {
  file: FileManagerFile;
  token: string;
  onPreview: (target: FilePreviewTarget) => void;
}) {
  const kind = fileKindFromName(file.name, file.content_type);
  const FileIcon = fileIcons[kind];
  const style = fileKindStyles[kind];
  const downloadUrl = file.download_url ?? `/api/v1/public/shares/${token}/files/${file.id}/download`;

  return (
    <li className="flex flex-wrap items-center gap-3 p-3 sm:flex-nowrap sm:p-4">
      <div className={cn("flex size-9 shrink-0 items-center justify-center rounded-lg", style.surface)}>
        <FileIcon className={cn("size-4", style.icon)} aria-hidden="true" />
      </div>
      <div className="min-w-0 flex-1">
        <span className="block truncate text-sm font-medium">{file.name}</span>
        <span className="text-muted-foreground block text-xs">
          {formatBytes(file.size_bytes)} · Modified {formatRelativeDate(file.updated_at)}
        </span>
      </div>
      <div className="ms-auto flex flex-wrap items-center justify-end gap-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() =>
            onPreview({
              id: file.id,
              name: file.name,
              contentType: file.content_type,
              sizeBytes: file.size_bytes,
              downloadUrl,
            })
          }
        >
          <Eye data-icon="inline-start" />
          Preview
        </Button>
        <Button asChild variant="outline" size="sm">
          <a href={resolveApiUrl(downloadUrl)} rel="noreferrer">
            <Download data-icon="inline-start" />
            Download
          </a>
        </Button>
      </div>
    </li>
  );
}
