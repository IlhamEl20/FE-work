"use client";

import { type FormEvent, useEffect, useMemo, useState } from "react";

import { CircleAlert } from "lucide-react";
import { toast } from "sonner";

import { ConfirmDialog } from "@/components/confirm-dialog";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { ApiError } from "@/lib/api/client";
import {
  createWhatsAppTemplate,
  updateWhatsAppTemplate,
  type WhatsAppTemplate,
  type WhatsAppTemplateInput,
} from "@/lib/api/whatsapp";
import { templatePlaceholders } from "@/lib/whatsapp/render-template";

import { TemplatePreview } from "./template-preview";

interface TemplateEditorDialogProps {
  open: boolean;
  template: WhatsAppTemplate | null;
  onOpenChange: (open: boolean) => void;
  onSaved: () => void;
}

export function TemplateEditorDialog({ open, template, onOpenChange, onSaved }: TemplateEditorDialogProps) {
  const [name, setName] = useState("");
  const [content, setContent] = useState("");
  const [isActive, setIsActive] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);

  useEffect(() => {
    if (!open) {
      return;
    }
    setName(template?.name ?? "");
    setContent(template?.content ?? "");
    setIsActive(template?.is_active ?? true);
    setError(null);
    setIsSubmitting(false);
    setConfirmOpen(false);
  }, [open, template]);

  const placeholders = useMemo(() => templatePlaceholders(content), [content]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isSubmitting) {
      return;
    }
    if (!name.trim() || !content.trim()) {
      setError("Nama dan isi template wajib diisi.");
      return;
    }
    setError(null);
    setConfirmOpen(true);
  };

  const handleConfirm = async () => {
    const input: WhatsAppTemplateInput = { name: name.trim(), content: content.trim(), is_active: isActive };
    setIsSubmitting(true);
    try {
      if (template) {
        await updateWhatsAppTemplate(template.id, input);
        toast.success("Template diperbarui");
      } else {
        await createWhatsAppTemplate(input);
        toast.success("Template dibuat");
      }
      setConfirmOpen(false);
      onSaved();
      onOpenChange(false);
    } catch (cause) {
      setError(cause instanceof ApiError ? cause.message : "Unable to save template.");
      setConfirmOpen(false);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-5xl">
          <DialogHeader>
            <DialogTitle>{template ? "Edit template" : "New template"}</DialogTitle>
            <DialogDescription>
              Gunakan placeholder seperti <code className="font-mono">{"{{nama}}"}</code> untuk personalisasi pesan.
            </DialogDescription>
          </DialogHeader>

          {error && (
            <Alert variant="destructive">
              <CircleAlert />
              <AlertTitle>Template gagal disimpan</AlertTitle>
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          <form onSubmit={handleSubmit} className="flex flex-col gap-5">
            <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
              <FieldGroup>
                <Field>
                  <FieldLabel htmlFor="template-name">Nama template</FieldLabel>
                  <Input
                    id="template-name"
                    value={name}
                    onChange={(event) => setName(event.target.value)}
                    placeholder="WEEKLY_REPORT"
                    maxLength={255}
                    required
                  />
                </Field>
                <Field>
                  <FieldLabel htmlFor="template-content">Isi pesan</FieldLabel>
                  <Textarea
                    id="template-content"
                    value={content}
                    onChange={(event) => setContent(event.target.value)}
                    placeholder={"Halo {{nama}},\n\nBerikut laporan periode {{periode}}."}
                    className="min-h-64 resize-y font-mono text-sm"
                    maxLength={4000}
                    required
                  />
                  <p className="text-muted-foreground text-xs">{content.length}/4000 karakter</p>
                </Field>
                <Field orientation="horizontal">
                  <div className="flex flex-col gap-0.5">
                    <FieldLabel htmlFor="template-active">Template aktif</FieldLabel>
                    <p className="text-muted-foreground text-xs">Hanya template aktif yang bisa dipakai broadcast.</p>
                  </div>
                  <Switch id="template-active" checked={isActive} onCheckedChange={setIsActive} />
                </Field>
                <div className="flex flex-wrap gap-1.5">
                  {placeholders.length > 0 ? (
                    placeholders.map((placeholder) => (
                      <Badge key={placeholder} variant="secondary" className="font-mono text-[10px]">
                        {`{{${placeholder}}}`}
                      </Badge>
                    ))
                  ) : (
                    <span className="text-muted-foreground text-xs">Belum ada placeholder.</span>
                  )}
                </div>
              </FieldGroup>

              <div className="flex flex-col gap-2">
                <span className="text-sm font-medium">Preview</span>
                <TemplatePreview content={content} />
              </div>
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={isSubmitting}>
                Cancel
              </Button>
              <Button type="submit" disabled={isSubmitting || !name.trim() || !content.trim()}>
                {isSubmitting && <Spinner />}
                {template ? "Save changes" : "Create template"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={(nextOpen) => {
          if (!isSubmitting) {
            setConfirmOpen(nextOpen);
          }
        }}
        title={template ? `Save template "${template.name}"?` : `Create template "${name.trim()}"?`}
        description={
          template
            ? "Save the updated template name, message content, and active status."
            : "Create the template with the current message content and active status."
        }
        confirmLabel={template ? "Save changes" : "Create template"}
        isPending={isSubmitting}
        onConfirm={handleConfirm}
      />
    </>
  );
}
