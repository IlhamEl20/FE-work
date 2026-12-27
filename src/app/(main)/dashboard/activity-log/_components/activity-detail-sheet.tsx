"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import type { ActivityLogEntry } from "@/lib/api/activity-log";

import { actorDisplay, formatActivityTime, formatDurationMS, outcomeMeta, severityMeta } from "./data";

interface ActivityDetailSheetProps {
  entry: ActivityLogEntry | null;
  onOpenChange: (open: boolean) => void;
}

function textOrDash(value?: string): string {
  const trimmed = value?.trim();
  return trimmed ? trimmed : "-";
}

function resourceText(entry: ActivityLogEntry): string {
  const type = entry.resource_type?.trim() ?? "";
  const id = entry.resource_id?.trim() ?? "";
  if (!type && !id) {
    return "-";
  }
  return `${type ? type : "resource"}${id ? ` | ${id}` : ""}`;
}

function DetailRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-[110px_minmax(0,1fr)] gap-3 border-b py-2 text-sm last:border-b-0">
      <span className="text-muted-foreground">{label}</span>
      <span className="min-w-0 break-words">{children}</span>
    </div>
  );
}

export function ActivityDetailSheet({ entry, onOpenChange }: ActivityDetailSheetProps) {
  const outcome = entry ? outcomeMeta[entry.outcome] : null;
  const severity = entry ? severityMeta[entry.severity] : null;

  return (
    <Sheet open={Boolean(entry)} onOpenChange={onOpenChange}>
      <SheetContent className="w-full overflow-y-auto sm:max-w-2xl">
        <SheetHeader>
          <SheetTitle>{entry?.action ?? "Activity detail"}</SheetTitle>
          <SheetDescription>
            {entry ? `${entry.module} · ${formatActivityTime(entry.created_at)}` : "Activity event details."}
          </SheetDescription>
        </SheetHeader>

        {entry && (
          <div className="flex flex-col gap-4 px-4 pb-4">
            <div className="flex flex-wrap gap-2">
              {outcome && (
                <Badge variant="outline" className={outcome.className}>
                  <span className={`size-1.5 rounded-full ${outcome.dotClassName}`} />
                  {outcome.label}
                </Badge>
              )}
              {severity && (
                <Badge variant="outline" className={severity.className}>
                  {severity.label}
                </Badge>
              )}
              <Badge variant="secondary">
                {entry.status_code} | {formatDurationMS(entry.duration_ms)}
              </Badge>
            </div>

            <div className="rounded-lg border px-3">
              <DetailRow label="Actor">{actorDisplay(entry)}</DetailRow>
              <DetailRow label="Actor type">{entry.actor_type}</DetailRow>
              <DetailRow label="Roles">{entry.actor_roles.length ? entry.actor_roles.join(", ") : "-"}</DetailRow>
              <DetailRow label="Module">{entry.module}</DetailRow>
              <DetailRow label="Action">
                <code className="font-mono text-xs">{entry.action}</code>
              </DetailRow>
              <DetailRow label="Method / Route">
                <code className="font-mono text-xs break-all">
                  {entry.method} {entry.route}
                </code>
              </DetailRow>
              <DetailRow label="Resource">{resourceText(entry)}</DetailRow>
              <DetailRow label="IP">{textOrDash(entry.ip)}</DetailRow>
              <DetailRow label="Request ID">
                <code className="font-mono text-xs break-all">{textOrDash(entry.request_id)}</code>
              </DetailRow>
              <DetailRow label="Error code">{textOrDash(entry.error_code)}</DetailRow>
              <DetailRow label="User agent">
                <span className="text-muted-foreground text-xs break-words">{textOrDash(entry.user_agent)}</span>
              </DetailRow>
            </div>

            <div className="flex flex-col gap-2">
              <h3 className="text-sm font-medium">Safe metadata</h3>
              <pre className="bg-muted/50 max-h-72 overflow-auto rounded-lg border p-3 font-mono text-xs">
                {JSON.stringify(entry.metadata, null, 2)}
              </pre>
            </div>
          </div>
        )}

        <SheetFooter>
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Close
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
