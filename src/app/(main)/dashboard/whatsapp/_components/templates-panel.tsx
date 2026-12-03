"use client";

import { useCallback, useEffect, useMemo, useState } from "react";

import { CircleAlert, MoreVertical, Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import { ApiError } from "@/lib/api/client";
import { deleteWhatsAppTemplate, listWhatsAppTemplates, type WhatsAppTemplate } from "@/lib/api/whatsapp";
import { templatePlaceholders } from "@/lib/whatsapp/render-template";

import { formatRelative } from "./data";
import { TemplateEditorDialog } from "./template-editor-dialog";

export function TemplatesPanel() {
  const [templates, setTemplates] = useState<WhatsAppTemplate[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [editorOpen, setEditorOpen] = useState(false);
  const [editing, setEditing] = useState<WhatsAppTemplate | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<WhatsAppTemplate | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const loadTemplates = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      setTemplates(await listWhatsAppTemplates());
    } catch (cause) {
      setError(cause instanceof ApiError ? cause.message : "Unable to load templates.");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void reloadKey;
    void loadTemplates();
  }, [loadTemplates, reloadKey]);

  const activeCount = useMemo(() => templates.filter((template) => template.is_active).length, [templates]);

  const handleDelete = async () => {
    if (!deleteTarget) {
      return;
    }
    setIsDeleting(true);
    try {
      await deleteWhatsAppTemplate(deleteTarget.id);
      toast.success(`Template ${deleteTarget.name} dihapus`);
      setDeleteTarget(null);
      setReloadKey((value) => value + 1);
    } catch (cause) {
      toast.error(cause instanceof ApiError ? cause.message : "Unable to delete template.");
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-medium">Templates</h2>
          <p className="text-muted-foreground text-sm">
            {templates.length} template · {activeCount} aktif
          </p>
        </div>
        <Button
          onClick={() => {
            setEditing(null);
            setEditorOpen(true);
          }}
        >
          <Plus data-icon="inline-start" />
          New template
        </Button>
      </div>

      {error && (
        <Alert variant="destructive">
          <CircleAlert />
          <AlertTitle>Template tidak tersedia</AlertTitle>
          <AlertDescription className="flex flex-col gap-3">
            <span>{error}</span>
            <Button size="sm" variant="outline" onClick={() => void loadTemplates()}>
              Try again
            </Button>
          </AlertDescription>
        </Alert>
      )}

      {isLoading && (
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {["t1", "t2", "t3", "t4"].map((key) => (
            <Skeleton key={key} className="h-48 w-full" />
          ))}
        </div>
      )}
      {!isLoading && templates.length === 0 && (
        <Empty className="min-h-64 border">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <Plus />
            </EmptyMedia>
            <EmptyTitle>Belum ada template</EmptyTitle>
            <EmptyDescription>Buat template pertama untuk mulai broadcast WhatsApp.</EmptyDescription>
          </EmptyHeader>
          <EmptyContent>
            <Button
              size="sm"
              onClick={() => {
                setEditing(null);
                setEditorOpen(true);
              }}
            >
              <Plus data-icon="inline-start" />
              New template
            </Button>
          </EmptyContent>
        </Empty>
      )}
      {!isLoading && templates.length > 0 && (
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {templates.map((template) => {
            const placeholders = templatePlaceholders(template.content);
            return (
              <Card key={template.id} size="sm" className="group/template">
                <CardHeader>
                  <div className="flex min-w-0 items-start justify-between gap-3">
                    <div className="flex min-w-0 flex-col gap-1.5">
                      <CardTitle className="truncate text-base">{template.name}</CardTitle>
                      <Badge variant={template.is_active ? "default" : "secondary"} className="w-fit">
                        {template.is_active ? "Active" : "Inactive"}
                      </Badge>
                    </div>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          aria-label={`Actions for ${template.name}`}
                          className="opacity-60 group-hover/template:opacity-100"
                        >
                          <MoreVertical />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem
                          onSelect={() => {
                            setEditing(template);
                            setEditorOpen(true);
                          }}
                        >
                          <Pencil />
                          Edit
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem variant="destructive" onSelect={() => setDeleteTarget(template)}>
                          <Trash2 />
                          Delete
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                </CardHeader>
                <CardContent className="flex flex-col gap-3">
                  <p className="text-muted-foreground line-clamp-4 min-h-20 text-sm whitespace-pre-wrap">
                    {template.content}
                  </p>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="text-muted-foreground">
                      {placeholders.length > 0 ? `${placeholders.length} placeholder` : "Tanpa placeholder"}
                    </span>
                    <span className="text-muted-foreground">Updated {formatRelative(template.updated_at)}</span>
                  </div>
                  {placeholders.length > 0 && (
                    <div className="flex flex-wrap gap-1">
                      {placeholders.slice(0, 4).map((placeholder) => (
                        <Badge key={placeholder} variant="outline" className="font-mono text-[10px]">
                          {`{{${placeholder}}}`}
                        </Badge>
                      ))}
                      {placeholders.length > 4 && (
                        <span className="text-muted-foreground text-xs">+{placeholders.length - 4}</span>
                      )}
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      <TemplateEditorDialog
        open={editorOpen}
        template={editing}
        onOpenChange={(open) => {
          setEditorOpen(open);
          if (!open) {
            setEditing(null);
          }
        }}
        onSaved={() => setReloadKey((value) => value + 1)}
      />

      <AlertDialog open={Boolean(deleteTarget)} onOpenChange={(open) => !open && setDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete template?</AlertDialogTitle>
            <AlertDialogDescription>
              {deleteTarget?.name ?? "This template"} akan dihapus permanen. Riwayat broadcast tetap tersimpan tanpa
              referensi template.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction variant="destructive" disabled={isDeleting} onClick={() => void handleDelete()}>
              {isDeleting && <Spinner />}
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
