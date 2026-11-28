"use client";

import { QrCode, RefreshCw } from "lucide-react";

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
import type { WhatsAppQR } from "@/lib/api/whatsapp";

interface QrDialogProps {
  open: boolean;
  qr: WhatsAppQR | null;
  isLoading: boolean;
  error: string | null;
  onOpenChange: (open: boolean) => void;
  onRefresh: () => void;
}

export function QrDialog({ open, qr, isLoading, error, onOpenChange, onRefresh }: QrDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Connect WhatsApp</DialogTitle>
          <DialogDescription>
            Open WhatsApp on your phone, go to Linked devices, and scan this code. The code refreshes automatically.
          </DialogDescription>
        </DialogHeader>

        <div className="flex min-h-64 flex-col items-center justify-center gap-3 rounded-xl border bg-muted/30 p-4">
          {isLoading ? (
            <Spinner className="size-6 text-muted-foreground" />
          ) : qr?.qr_code ? (
            <img src={qr.qr_code} alt="WhatsApp pairing QR code" className="size-56 rounded-lg bg-white p-2" />
          ) : (
            <div className="flex flex-col items-center gap-2 text-center text-sm text-muted-foreground">
              <QrCode className="size-10" />
              <p>{error ?? "QR code is not ready yet."}</p>
            </div>
          )}
        </div>

        <DialogFooter>
          <Button type="button" variant="outline" onClick={onRefresh} disabled={isLoading}>
            <RefreshCw data-icon="inline-start" />
            Refresh QR
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
