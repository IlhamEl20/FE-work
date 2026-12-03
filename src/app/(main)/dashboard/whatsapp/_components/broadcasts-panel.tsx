"use client";

import { useCallback, useEffect, useMemo, useState } from "react";

import { CircleAlert, Eye, Plus } from "lucide-react";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ApiError } from "@/lib/api/client";
import {
  listWhatsAppBroadcasts,
  listWhatsAppTemplates,
  type WhatsAppBroadcast,
  type WhatsAppTemplate,
} from "@/lib/api/whatsapp";

import { BroadcastComposerDialog } from "./broadcast-composer-dialog";
import { BroadcastDetailSheet } from "./broadcast-detail-sheet";
import { broadcastStatusMeta, formatDate, formatRelative } from "./data";

interface BroadcastsPanelProps {
  maxRecipients: number;
}

export function BroadcastsPanel({ maxRecipients }: BroadcastsPanelProps) {
  const [broadcasts, setBroadcasts] = useState<WhatsAppBroadcast[]>([]);
  const [templates, setTemplates] = useState<WhatsAppTemplate[]>([]);
  const [total, setTotal] = useState(0);
  const [statusFilter, setStatusFilter] = useState("all");
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [composerOpen, setComposerOpen] = useState(false);
  const [detailID, setDetailID] = useState<string | null>(null);

  const load = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const [templateList, broadcastList] = await Promise.all([
        listWhatsAppTemplates(),
        listWhatsAppBroadcasts({
          status: statusFilter === "all" ? undefined : statusFilter,
          limit: 50,
        }),
      ]);
      setTemplates(templateList);
      setBroadcasts(broadcastList.data);
      setTotal(broadcastList.meta.total);
    } catch (cause) {
      setError(cause instanceof ApiError ? cause.message : "Unable to load broadcasts.");
    } finally {
      setIsLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    void reloadKey;
    void load();
  }, [load, reloadKey]);

  const activeTemplates = useMemo(() => templates.filter((template) => template.is_active), [templates]);
  const templateByID = useMemo(() => new Map(templates.map((template) => [template.id, template])), [templates]);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-medium">Broadcasts</h2>
          <p className="text-muted-foreground text-sm">
            {total} broadcast · {activeTemplates.length} template aktif
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger size="sm" className="w-36">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All status</SelectItem>
              <SelectItem value="PENDING">Pending</SelectItem>
              <SelectItem value="RUNNING">Running</SelectItem>
              <SelectItem value="FINISHED">Finished</SelectItem>
              <SelectItem value="PARTIAL">Partial</SelectItem>
              <SelectItem value="CANCELLED">Cancelled</SelectItem>
            </SelectContent>
          </Select>
          <Button size="sm" onClick={() => setComposerOpen(true)} disabled={activeTemplates.length === 0}>
            <Plus data-icon="inline-start" />
            New broadcast
          </Button>
        </div>
      </div>

      {error && (
        <Alert variant="destructive">
          <CircleAlert />
          <AlertTitle>Broadcast tidak tersedia</AlertTitle>
          <AlertDescription className="flex flex-col gap-3">
            <span>{error}</span>
            <Button size="sm" variant="outline" onClick={() => void load()}>
              Try again
            </Button>
          </AlertDescription>
        </Alert>
      )}

      {isLoading && (
        <div className="flex flex-col gap-2">
          {["b1", "b2", "b3", "b4"].map((key) => (
            <Skeleton key={key} className="h-14 w-full" />
          ))}
        </div>
      )}
      {!isLoading && broadcasts.length === 0 && (
        <Empty className="min-h-64 border">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <Plus />
            </EmptyMedia>
            <EmptyTitle>Belum ada broadcast</EmptyTitle>
            <EmptyDescription>Buat broadcast pertama dari template yang aktif.</EmptyDescription>
          </EmptyHeader>
          <EmptyContent>
            <Button size="sm" onClick={() => setComposerOpen(true)} disabled={activeTemplates.length === 0}>
              <Plus data-icon="inline-start" />
              New broadcast
            </Button>
          </EmptyContent>
        </Empty>
      )}
      {!isLoading && broadcasts.length > 0 && (
        <div className="overflow-hidden rounded-lg border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Created</TableHead>
                <TableHead>Template</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="hidden sm:table-cell">Progress</TableHead>
                <TableHead className="hidden md:table-cell">Failed</TableHead>
                <TableHead className="w-16">
                  <span className="sr-only">Actions</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {broadcasts.map((broadcast) => {
                const meta = broadcastStatusMeta[broadcast.status];
                const templateName = templateByID.get(broadcast.template_id ?? "")?.name ?? "Template dihapus";
                const completed =
                  broadcast.sent_count + broadcast.failed_count + broadcast.unknown_count + broadcast.cancelled_count;
                return (
                  <TableRow key={broadcast.id}>
                    <TableCell>
                      <div className="flex flex-col">
                        <span className="text-sm">{formatDate(broadcast.created_at)}</span>
                        <span className="text-muted-foreground text-xs">{formatRelative(broadcast.created_at)}</span>
                      </div>
                    </TableCell>
                    <TableCell className="max-w-48 truncate">{templateName}</TableCell>
                    <TableCell>
                      <Badge variant="outline" className={meta.className}>
                        <span className={`size-1.5 rounded-full ${meta.dotClassName}`} />
                        {meta.label}
                      </Badge>
                    </TableCell>
                    <TableCell className="hidden sm:table-cell">
                      <span className="text-sm tabular-nums">
                        {completed}/{broadcast.total}
                      </span>
                    </TableCell>
                    <TableCell className="text-muted-foreground hidden text-sm tabular-nums md:table-cell">
                      {broadcast.failed_count}
                    </TableCell>
                    <TableCell>
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        aria-label="View broadcast"
                        onClick={() => setDetailID(broadcast.id)}
                      >
                        <Eye />
                      </Button>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      )}

      <BroadcastComposerDialog
        open={composerOpen}
        templates={templates}
        maxRecipients={maxRecipients}
        onOpenChange={setComposerOpen}
        onCreated={(broadcast) => {
          setComposerOpen(false);
          setDetailID(broadcast.id);
          setReloadKey((value) => value + 1);
        }}
      />

      <BroadcastDetailSheet
        open={Boolean(detailID)}
        broadcastId={detailID}
        templates={templates}
        onOpenChange={(open) => !open && setDetailID(null)}
      />
    </div>
  );
}
