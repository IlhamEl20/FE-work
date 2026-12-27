"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { CircleAlert, Eye, RefreshCw, ScrollText, Search } from "lucide-react";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { Input } from "@/components/ui/input";
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group";
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { type ActivityLogEntry, listActivityLogs } from "@/lib/api/activity-log";
import { ApiError } from "@/lib/api/client";

import { ActivityDetailSheet } from "./activity-detail-sheet";
import {
  activityModuleOptions,
  activityOutcomeOptions,
  actorDisplay,
  formatActivityTime,
  formatDurationMS,
  outcomeMeta,
  severityMeta,
} from "./data";

const PAGE_SIZE = 20;

export function ActivityLog() {
  const [logs, setLogs] = useState<ActivityLogEntry[]>([]);
  const [total, setTotal] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [reloadKey, setReloadKey] = useState(0);
  const [query, setQuery] = useState("");
  const debouncedQuery = useDebouncedValue(query, 300);
  const [moduleFilter, setModuleFilter] = useState("all");
  const [outcomeFilter, setOutcomeFilter] = useState("all");
  const [actionFilter, setActionFilter] = useState("");
  const [actorFilter, setActorFilter] = useState("");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [selected, setSelected] = useState<ActivityLogEntry | null>(null);
  const requestId = useRef(0);

  useEffect(() => {
    void debouncedQuery;
    setPage(1);
  }, [debouncedQuery]);

  const load = useCallback(async () => {
    const currentRequest = ++requestId.current;
    setIsLoading(true);
    setError(null);
    try {
      const result = await listActivityLogs({
        page,
        limit: PAGE_SIZE,
        module: moduleFilter === "all" ? undefined : moduleFilter,
        outcome: outcomeFilter === "all" ? undefined : outcomeFilter,
        action: actionFilter.trim() || undefined,
        actor: actorFilter.trim() || undefined,
        q: debouncedQuery.trim() || undefined,
        from: fromDate ? new Date(`${fromDate}T00:00:00`).toISOString() : undefined,
        to: toDate ? new Date(`${toDate}T23:59:59.999`).toISOString() : undefined,
      });
      if (currentRequest !== requestId.current) {
        return;
      }
      setLogs(result.data);
      setTotal(result.meta.total);
    } catch (cause) {
      if (currentRequest !== requestId.current) {
        return;
      }
      setError(cause instanceof ApiError ? cause.message : "Unable to load activity logs.");
    } finally {
      if (currentRequest === requestId.current) {
        setIsLoading(false);
      }
    }
  }, [actionFilter, actorFilter, debouncedQuery, fromDate, moduleFilter, outcomeFilter, page, toDate]);

  useEffect(() => {
    void reloadKey;
    void load();
  }, [load, reloadKey]);

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const hasFilters = Boolean(
    debouncedQuery.trim() ||
      moduleFilter !== "all" ||
      outcomeFilter !== "all" ||
      actionFilter ||
      actorFilter ||
      fromDate ||
      toDate,
  );

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="flex flex-col gap-1">
          <div className="flex items-center gap-2">
            <ScrollText className="text-muted-foreground size-6" />
            <h1 className="text-3xl leading-none tracking-tight">Activity Log</h1>
          </div>
          <p className="text-muted-foreground text-sm">
            Superadmin-only audit trail untuk authentication, perubahan data, dan akses yang ditolak.
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={() => setReloadKey((value) => value + 1)} disabled={isLoading}>
          {isLoading ? <Spinner /> : <RefreshCw data-icon="inline-start" />}
          Refresh
        </Button>
      </div>

      <Card>
        <CardHeader className="gap-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <CardTitle className="text-base">Audit events</CardTitle>
              <CardDescription>{total} events recorded</CardDescription>
            </div>
            <CardAction>
              <Badge variant="outline">
                <ScrollText />
                Only superadmin
              </Badge>
            </CardAction>
          </div>
          <div className="grid gap-2 md:grid-cols-2 xl:grid-cols-4">
            <InputGroup className="h-8 md:col-span-2 xl:col-span-1">
              <InputGroupAddon align="inline-start">
                <Search className="size-3.5" />
              </InputGroupAddon>
              <InputGroupInput
                className="h-8"
                placeholder="Search actor, action, route..."
                value={query}
                onChange={(event) => setQuery(event.target.value)}
              />
            </InputGroup>
            <Select
              value={moduleFilter}
              onValueChange={(value) => {
                setModuleFilter(value);
                setPage(1);
              }}
            >
              <SelectTrigger size="sm" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectGroup>
                  {activityModuleOptions.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectGroup>
              </SelectContent>
            </Select>
            <Select
              value={outcomeFilter}
              onValueChange={(value) => {
                setOutcomeFilter(value);
                setPage(1);
              }}
            >
              <SelectTrigger size="sm" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectGroup>
                  {activityOutcomeOptions.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectGroup>
              </SelectContent>
            </Select>
            <Input
              className="h-8"
              placeholder="Action, e.g. users.reset_mfa"
              value={actionFilter}
              onChange={(event) => {
                setActionFilter(event.target.value);
                setPage(1);
              }}
            />
            <Input
              className="h-8"
              placeholder="Actor username"
              value={actorFilter}
              onChange={(event) => {
                setActorFilter(event.target.value);
                setPage(1);
              }}
            />
            <Input
              className="h-8"
              type="date"
              aria-label="From date"
              value={fromDate}
              onChange={(event) => {
                setFromDate(event.target.value);
                setPage(1);
              }}
            />
            <Input
              className="h-8"
              type="date"
              aria-label="To date"
              value={toDate}
              onChange={(event) => {
                setToDate(event.target.value);
                setPage(1);
              }}
            />
          </div>
          {hasFilters && (
            <div>
              <Button
                type="button"
                size="sm"
                variant="ghost"
                onClick={() => {
                  setQuery("");
                  setModuleFilter("all");
                  setOutcomeFilter("all");
                  setActionFilter("");
                  setActorFilter("");
                  setFromDate("");
                  setToDate("");
                  setPage(1);
                }}
              >
                Clear filters
              </Button>
            </div>
          )}
        </CardHeader>

        <CardContent className="px-0">
          {error ? (
            <div className="px-4">
              <Alert variant="destructive">
                <CircleAlert />
                <AlertTitle>Unable to load activity logs</AlertTitle>
                <AlertDescription className="flex flex-col gap-3">
                  <span>{error}</span>
                  <Button size="sm" variant="outline" onClick={() => setReloadKey((value) => value + 1)}>
                    Try again
                  </Button>
                </AlertDescription>
              </Alert>
            </div>
          ) : isLoading && logs.length === 0 ? (
            <div className="flex flex-col gap-2 px-4">
              {["a1", "a2", "a3", "a4", "a5"].map((key) => (
                <Skeleton key={key} className="h-12 w-full" />
              ))}
            </div>
          ) : logs.length === 0 ? (
            <Empty className="min-h-56">
              <EmptyHeader>
                <EmptyMedia variant="icon">
                  <ScrollText />
                </EmptyMedia>
                <EmptyTitle>No activity found</EmptyTitle>
                <EmptyDescription>
                  {hasFilters ? "Try changing your filters." : "Activity will appear here as users make changes."}
                </EmptyDescription>
              </EmptyHeader>
            </Empty>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="pl-4">Time</TableHead>
                    <TableHead>Actor</TableHead>
                    <TableHead>Event</TableHead>
                    <TableHead>Outcome</TableHead>
                    <TableHead className="hidden lg:table-cell">IP</TableHead>
                    <TableHead className="hidden md:table-cell">Duration</TableHead>
                    <TableHead className="w-12">
                      <span className="sr-only">Details</span>
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {logs.map((entry) => {
                    const outcome = outcomeMeta[entry.outcome] ?? outcomeMeta.failure;
                    const severity = severityMeta[entry.severity] ?? severityMeta.info;
                    return (
                      <TableRow key={entry.id}>
                        <TableCell className="pl-4 text-sm whitespace-nowrap">
                          {formatActivityTime(entry.created_at)}
                        </TableCell>
                        <TableCell>
                          <div className="flex flex-col gap-0.5">
                            <span className="text-sm font-medium">{actorDisplay(entry)}</span>
                            <span className="text-muted-foreground text-xs">{entry.actor_type}</span>
                          </div>
                        </TableCell>
                        <TableCell className="max-w-72">
                          <div className="flex flex-col gap-1">
                            <code className="truncate font-mono text-xs">{entry.action}</code>
                            <div className="flex flex-wrap items-center gap-1.5">
                              <Badge variant="outline" className="text-[10px]">
                                {entry.module}
                              </Badge>
                              <Badge variant="outline" className={`text-[10px] ${severity.className}`}>
                                {severity.label}
                              </Badge>
                              {entry.error_code && (
                                <span className="text-destructive truncate font-mono text-[10px]">
                                  {entry.error_code}
                                </span>
                              )}
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline" className={outcome.className}>
                            <span className={`size-1.5 rounded-full ${outcome.dotClassName}`} />
                            {outcome.label}
                          </Badge>
                          <span className="text-muted-foreground mt-1 block text-xs tabular-nums">
                            {entry.status_code}
                          </span>
                        </TableCell>
                        <TableCell className="hidden font-mono text-xs lg:table-cell">
                          {entry.ip ? entry.ip : "-"}
                        </TableCell>
                        <TableCell className="text-muted-foreground hidden text-xs tabular-nums md:table-cell">
                          {formatDurationMS(entry.duration_ms)}
                        </TableCell>
                        <TableCell>
                          <Button
                            variant="ghost"
                            size="icon-sm"
                            aria-label={`View details for ${entry.action}`}
                            onClick={() => setSelected(entry)}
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
        </CardContent>
      </Card>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <span className="text-muted-foreground text-sm tabular-nums">
          Page {page} of {totalPages}
        </span>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            disabled={page <= 1 || isLoading}
            onClick={() => setPage((value) => Math.max(1, value - 1))}
          >
            Previous
          </Button>
          <Button
            variant="outline"
            size="sm"
            disabled={page >= totalPages || isLoading}
            onClick={() => setPage((value) => Math.min(totalPages, value + 1))}
          >
            Next
          </Button>
        </div>
      </div>

      <ActivityDetailSheet entry={selected} onOpenChange={(open) => !open && setSelected(null)} />
    </div>
  );
}
