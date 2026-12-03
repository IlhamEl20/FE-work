"use client";

import { type ChangeEvent, type FormEvent, useEffect, useMemo, useRef, useState } from "react";

import { CircleAlert, FileUp, Send } from "lucide-react";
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
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";
import { ApiError } from "@/lib/api/client";
import { createWhatsAppBroadcast, type WhatsAppBroadcast, type WhatsAppTemplate } from "@/lib/api/whatsapp";
import { parseRecipients } from "@/lib/whatsapp/parse-recipients";
import { templatePlaceholders } from "@/lib/whatsapp/render-template";

import { TemplatePreview } from "./template-preview";

interface BroadcastComposerDialogProps {
  open: boolean;
  templates: WhatsAppTemplate[];
  maxRecipients: number;
  onOpenChange: (open: boolean) => void;
  onCreated: (broadcast: WhatsAppBroadcast) => void;
}

export function BroadcastComposerDialog({
  open,
  templates,
  maxRecipients,
  onOpenChange,
  onCreated,
}: BroadcastComposerDialogProps) {
  const activeTemplates = useMemo(() => templates.filter((template) => template.is_active), [templates]);
  const [templateID, setTemplateID] = useState("");
  const [recipientText, setRecipientText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) {
      return;
    }
    setTemplateID(activeTemplates[0]?.id ?? "");
    setRecipientText("");
    setError(null);
    setIsSubmitting(false);
    setConfirmOpen(false);
  }, [open, activeTemplates]);

  const selectedTemplate = activeTemplates.find((template) => template.id === templateID) ?? null;
  const placeholders = useMemo(
    () => (selectedTemplate ? templatePlaceholders(selectedTemplate.content) : []),
    [selectedTemplate],
  );
  const parsed = useMemo(() => parseRecipients(recipientText, placeholders), [recipientText, placeholders]);
  const missingRows = parsed.recipients.filter((recipient) =>
    placeholders.some((placeholder) => !recipient.variables[placeholder]?.trim()),
  );
  const overLimit = maxRecipients > 0 && parsed.recipients.length > maxRecipients;
  const canSubmit =
    Boolean(selectedTemplate) &&
    parsed.recipients.length > 0 &&
    parsed.errors.length === 0 &&
    parsed.duplicatePhones.length === 0 &&
    missingRows.length === 0 &&
    !overLimit;

  const firstRecipient = parsed.recipients[0];
  const previewVariables = firstRecipient?.variables ?? {};

  const handleFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) {
      return;
    }
    try {
      setRecipientText(await file.text());
      setError(null);
    } catch {
      setError("Unable to read the selected file.");
    }
  };

  const handleReview = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!canSubmit) {
      return;
    }
    setConfirmOpen(true);
  };

  const handleSubmit = async () => {
    if (!selectedTemplate || !canSubmit || isSubmitting) {
      return;
    }
    setIsSubmitting(true);
    setError(null);
    try {
      const broadcast = await createWhatsAppBroadcast({
        template_id: selectedTemplate.id,
        recipients: parsed.recipients.map((recipient) => ({
          phone: recipient.phone,
          variables: recipient.variables,
        })),
      });
      toast.success(`Broadcast dibuat untuk ${broadcast.total} penerima`);
      setConfirmOpen(false);
      onCreated(broadcast);
    } catch (cause) {
      setError(cause instanceof ApiError ? cause.message : "Unable to create broadcast.");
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
            <DialogTitle>New broadcast</DialogTitle>
            <DialogDescription>
              Pilih template, masukkan penerima, lalu review sebelum dikirim. Broadcast langsung masuk queue.
            </DialogDescription>
          </DialogHeader>

          {error && (
            <Alert variant="destructive">
              <CircleAlert />
              <AlertTitle>Broadcast gagal dibuat</AlertTitle>
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          {activeTemplates.length === 0 ? (
            <Alert>
              <CircleAlert />
              <AlertTitle>Tidak ada template aktif</AlertTitle>
              <AlertDescription>Aktifkan minimal satu template sebelum membuat broadcast.</AlertDescription>
            </Alert>
          ) : (
            <form onSubmit={handleReview} className="flex flex-col gap-5">
              <div className="grid gap-5 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)]">
                <div className="flex flex-col gap-4">
                  <FieldGroup>
                    <Field>
                      <FieldLabel htmlFor="broadcast-template">Template</FieldLabel>
                      <Select value={templateID} onValueChange={setTemplateID}>
                        <SelectTrigger id="broadcast-template" className="w-full">
                          <SelectValue placeholder="Pilih template" />
                        </SelectTrigger>
                        <SelectContent>
                          {activeTemplates.map((template) => (
                            <SelectItem key={template.id} value={template.id}>
                              {template.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </Field>
                    <Field>
                      <div className="flex items-center justify-between gap-3">
                        <FieldLabel htmlFor="broadcast-recipients">Recipients CSV / TSV</FieldLabel>
                        <Button type="button" variant="outline" size="sm" onClick={() => fileInputRef.current?.click()}>
                          <FileUp data-icon="inline-start" />
                          Upload
                        </Button>
                      </div>
                      <Textarea
                        id="broadcast-recipients"
                        value={recipientText}
                        onChange={(event) => setRecipientText(event.target.value)}
                        placeholder={
                          placeholders.length > 0
                            ? `phone,${placeholders.join(",")}\n6281234567890,Budi,ABC123`
                            : "6281234567890\n6281234567891"
                        }
                        className="min-h-52 resize-y font-mono text-sm"
                        spellCheck={false}
                      />
                      <input
                        ref={fileInputRef}
                        type="file"
                        accept=".csv,.tsv,text/csv,text/tab-separated-values,text/plain"
                        className="hidden"
                        onChange={(event) => void handleFile(event)}
                      />
                      <p className="text-muted-foreground text-xs">
                        Gunakan header <code className="font-mono">phone</code>. Kolom lain menjadi variabel template.
                        Nomor grup seperti <code className="font-mono">...@g.us</code> juga didukung.
                      </p>
                    </Field>
                  </FieldGroup>

                  {recipientText.trim() && (
                    <div className="flex flex-wrap gap-2 text-xs">
                      <Badge variant="secondary">{parsed.recipients.length} penerima</Badge>
                      {parsed.headers.length > 0 && <Badge variant="outline">{parsed.headers.join(" · ")}</Badge>}
                      {parsed.duplicatePhones.length > 0 && (
                        <Badge variant="destructive">{parsed.duplicatePhones.length} duplikat</Badge>
                      )}
                      {missingRows.length > 0 && (
                        <Badge variant="destructive">{missingRows.length} baris kurang variabel</Badge>
                      )}
                      {overLimit && <Badge variant="destructive">Maksimal {maxRecipients} penerima</Badge>}
                    </div>
                  )}

                  {(parsed.errors.length > 0 || parsed.duplicatePhones.length > 0 || missingRows.length > 0) && (
                    <Alert variant="destructive">
                      <CircleAlert />
                      <AlertTitle>Periksa daftar penerima</AlertTitle>
                      <AlertDescription>
                        <ul className="list-disc pl-4">
                          {parsed.errors.slice(0, 4).map((message) => (
                            <li key={message}>{message}</li>
                          ))}
                          {parsed.duplicatePhones.slice(0, 3).map((phone) => (
                            <li key={phone}>Nomor duplikat: {phone}</li>
                          ))}
                          {missingRows.slice(0, 3).map((recipient) => (
                            <li key={recipient.rowNumber}>
                              Baris {recipient.rowNumber}: variabel template belum lengkap.
                            </li>
                          ))}
                        </ul>
                      </AlertDescription>
                    </Alert>
                  )}
                </div>

                <div className="flex flex-col gap-2">
                  <span className="text-sm font-medium">Preview penerima pertama</span>
                  <TemplatePreview
                    content={selectedTemplate?.content ?? ""}
                    variables={previewVariables}
                    className="min-h-56"
                  />
                  {selectedTemplate && placeholders.length > 0 && (
                    <p className="text-muted-foreground text-xs">
                      Variabel: {placeholders.map((placeholder) => `{{${placeholder}}}`).join(", ")}
                    </p>
                  )}
                </div>
              </div>

              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                  Cancel
                </Button>
                <Button type="submit" disabled={!canSubmit}>
                  <Send data-icon="inline-start" />
                  Review broadcast
                </Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>

      <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Kirim broadcast sekarang?</AlertDialogTitle>
            <AlertDialogDescription>
              {parsed.recipients.length} penerima akan menerima template {selectedTemplate?.name ?? "-"}. Pesan yang
              sudah masuk queue tidak bisa ditarik kembali.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isSubmitting}>Back</AlertDialogCancel>
            <AlertDialogAction disabled={isSubmitting} onClick={() => void handleSubmit()}>
              {isSubmitting && <Spinner />}
              Send broadcast
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
