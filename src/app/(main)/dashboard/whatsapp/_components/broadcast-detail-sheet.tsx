"use client";

import { useCallback, useEffect, useState } from "react";

import { Ban, CircleAlert, RefreshCw } from "lucide-react";
import { toast } from "sonner";

import { ConfirmDialog } from "@/components/confirm-dialog";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Spinner } from "@/components/ui/spinner";
import { ApiError } from "@/lib/api/client";
import {
  cancelWhatsAppBroadcast,
  getWhatsAppBroadcast,
  retryWhatsAppBroadcast,
  type WhatsAppBroadcast,
  type WhatsAppBroadcastMessage,
  type WhatsAppTemplate,
} from "@/lib/api/whatsapp";

import { broadcastStatusMeta, formatDate, formatRelative, messageStatusMeta } from "./data";

interface BroadcastDetailSheetProps {
  open: boolean;
  broadcastId: string | null;
  templates: WhatsAppTemplate[];
  onOpenChange: (open: boolean) => void;
}

interface DetailState {
  broadcast: WhatsAppBroadcast;
  recipients: WhatsAppBroadcastMessage[];
}

export function BroadcastDetailSheet({ open, broadcastId, templates, onOpenChange }: BroadcastDetailSheetProps) {
  const [detail, setDetail] = useState<DetailState | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isActing, setIsActing] = useState(false);
  const [confirmAction, setConfirmAction] = useState<"cancel" | "retry" | null>(null);
  const [pollKey, setPollKey] = useState(0);

  const load = useCallback(
    async (silent = false) => {
      if (!broadcastId) {
        return null;
      }
      if (!silent) {
        setIsLoading(true);
      }
      setError(null);
      try {
        const next = await getWhatsAppBroadcast(broadcastId);
        setDetail(next);
        return next;
      } catch (cause) {
        setError(cause instanceof ApiError ? cause.message : "Unable to load broadcast.");
        return null;
      } finally {
        if (!silent) {
          setIsLoading(false);
        }
      }
    },
    [broadcastId],
  );

  useEffect(() => {
    void pollKey;
    if (!open || !broadcastId) {
      setDetail(null);
      setError(null);
      setConfirmAction(null);
      return;
    }
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | undefined;

    const poll = async () => {
      const next = await load();
      if (cancelled || !next) {
        return;
      }
      if (next.broadcast.status === "PENDING" || next.broadcast.status === "RUNNING") {
        timer = setTimeout(() => void poll(), 2500);
      }
    };

    void poll();

    return () => {
      cancelled = true;
      if (timer) {
        clearTimeout(timer);
      }
    };
  }, [open, broadcastId, load, pollKey]);

  const handleCancel = async () => {
    if (!detail || isActing) {
      return;
    }
    setIsActing(true);
    try {
      await cancelWhatsAppBroadcast(detail.broadcast.id);
      toast.success("Broadcast dibatalkan");
      setConfirmAction(null);
      await load(true);
    } catch (cause) {
      toast.error(cause instanceof ApiError ? cause.message : "Unable to cancel broadcast.");
      setConfirmAction(null);
    } finally {
      setIsActing(false);
    }
  };

  const handleRetry = async () => {
    if (!detail || isActing) {
      return;
    }
    setIsActing(true);
    try {
      await retryWhatsAppBroadcast(detail.broadcast.id);
      toast.success("Pesan gagal dijadwalkan ulang");
      setConfirmAction(null);
      await load(true);
      setPollKey((value) => value + 1);
    } catch (cause) {
      toast.error(cause instanceof ApiError ? cause.message : "Unable to retry broadcast.");
      setConfirmAction(null);
    } finally {
      setIsActing(false);
    }
  };

  const broadcast = detail?.broadcast;
  const statusMeta = broadcast ? broadcastStatusMeta[broadcast.status] : null;
  const templateName = templates.find((template) => template.id === broadcast?.template_id)?.name ?? "Template";
  const completed = broadcast
    ? broadcast.sent_count + broadcast.failed_count + broadcast.unknown_count + broadcast.cancelled_count
    : 0;
  const progress = broadcast && broadcast.total > 0 ? Math.round((completed / broadcast.total) * 100) : 0;
  const canCancel = broadcast?.status === "PENDING" || broadcast?.status === "RUNNING";
  const canRetry = Boolean(broadcast && broadcast.failed_count > 0);

  return (
    <>
      <Sheet open={open} onOpenChange={onOpenChange}>
        <SheetContent className="w-full sm:max-w-2xl">
          <SheetHeader>
            <SheetTitle>Broadcast detail</SheetTitle>
            <SheetDescription>
              {broadcast ? `${templateName} · ${formatDate(broadcast.created_at)}` : "Memuat detail broadcast..."}
            </SheetDescription>
          </SheetHeader>

          {error && (
            <Alert variant="destructive">
              <CircleAlert />
              <AlertTitle>Gagal memuat broadcast</AlertTitle>
              <AlertDescription className="flex flex-col gap-3">
                <span>{error}</span>
                <Button size="sm" variant="outline" onClick={() => void load()}>
                  Try again
                </Button>
              </AlertDescription>
            </Alert>
          )}

          {isLoading && !detail && (
            <div className="flex items-center justify-center py-16">
              <Spinner className="text-muted-foreground size-6" />
            </div>
          )}
          {broadcast && statusMeta && (
            <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-4 pb-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <Badge variant="outline" className={statusMeta.className}>
                  <span className={`size-1.5 rounded-full ${statusMeta.dotClassName}`} />
                  {statusMeta.label}
                </Badge>
                <span className="text-muted-foreground text-xs">Updated {formatRelative(broadcast.updated_at)}</span>
              </div>

              <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between text-sm">
                  <span className="font-medium">Progress</span>
                  <span className="text-muted-foreground tabular-nums">
                    {completed}/{broadcast.total}
                  </span>
                </div>
                <Progress value={progress} />
                <div className="text-muted-foreground grid grid-cols-2 gap-2 text-xs sm:grid-cols-4">
                  <span>Sent {broadcast.sent_count}</span>
                  <span>Failed {broadcast.failed_count}</span>
                  <span>Unknown {broadcast.unknown_count}</span>
                  <span>Pending {broadcast.pending_count}</span>
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                {canCancel && (
                  <Button variant="outline" size="sm" disabled={isActing} onClick={() => setConfirmAction("cancel")}>
                    {isActing ? <Spinner /> : <Ban data-icon="inline-start" />}
                    Cancel broadcast
                  </Button>
                )}
                {canRetry && (
                  <Button variant="outline" size="sm" disabled={isActing} onClick={() => setConfirmAction("retry")}>
                    {isActing ? <Spinner /> : <RefreshCw data-icon="inline-start" />}
                    Retry failed
                  </Button>
                )}
              </div>

              <div className="flex min-h-0 flex-col gap-2">
                <h3 className="text-sm font-medium">Recipients</h3>
                <div className="overflow-hidden rounded-lg border">
                  <div className="text-muted-foreground bg-muted/50 grid grid-cols-[1fr_auto] gap-3 border-b px-3 py-2 text-xs font-medium">
                    <span>Phone</span>
                    <span>Status</span>
                  </div>
                  <div className="max-h-80 overflow-y-auto">
                    {detail.recipients.map((recipient) => {
                      const messageMeta = messageStatusMeta[recipient.status];
                      const target = recipient.chat_id.endsWith("@g.us") ? recipient.chat_id : recipient.phone;
                      return (
                        <div
                          key={recipient.id}
                          className="grid grid-cols-[1fr_auto] items-start gap-3 border-b px-3 py-2 text-sm last:border-b-0"
                        >
                          <div className="min-w-0">
                            <p className="truncate font-mono text-xs">{target}</p>
                            {recipient.error_reason && (
                              <p className="text-destructive mt-0.5 line-clamp-2 text-xs">{recipient.error_reason}</p>
                            )}
                          </div>
                          <span className={`text-xs font-medium ${messageMeta.className}`}>{messageMeta.label}</span>
                        </div>
                      );
                    })}
                    {detail.recipients.length === 0 && (
                      <p className="text-muted-foreground px-3 py-6 text-center text-sm">Belum ada penerima.</p>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          <SheetFooter>
            <Button variant="outline" onClick={() => onOpenChange(false)}>
              Close
            </Button>
          </SheetFooter>
        </SheetContent>
      </Sheet>
      <ConfirmDialog
        open={confirmAction !== null}
        onOpenChange={(nextOpen) => {
          if (!nextOpen) {
            setConfirmAction(null);
          }
        }}
        title={confirmAction === "cancel" ? "Cancel this broadcast?" : "Retry failed messages?"}
        description={
          confirmAction === "cancel"
            ? "Pending messages will be cancelled and the action cannot be undone."
            : `${broadcast?.failed_count ?? 0} failed messages will be scheduled for another delivery attempt.`
        }
        confirmLabel={confirmAction === "cancel" ? "Cancel broadcast" : "Retry failed"}
        variant={confirmAction === "cancel" ? "destructive" : "default"}
        isPending={isActing}
        onConfirm={confirmAction === "cancel" ? handleCancel : handleRetry}
      />
    </>
  );
}
