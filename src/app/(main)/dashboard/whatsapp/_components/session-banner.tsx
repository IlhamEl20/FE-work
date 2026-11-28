"use client";

import { CircleAlert, QrCode, RefreshCw } from "lucide-react";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import type { WhatsAppSession } from "@/lib/api/whatsapp";

interface SessionBannerProps {
  session: WhatsAppSession | null;
  isLoading: boolean;
  canManage: boolean;
  onShowQR: () => void;
}

export function SessionBanner({ session, isLoading, canManage, onShowQR }: SessionBannerProps) {
  if (isLoading && !session) {
    return (
      <div className="flex items-center gap-2 border-b px-4 py-2 text-xs text-muted-foreground">
        <Spinner className="size-3.5" />
        Checking WhatsApp connection...
      </div>
    );
  }

  if (!session) {
    return (
      <div className="border-b px-4 py-3">
        <Alert variant="destructive">
          <CircleAlert />
          <AlertTitle>WhatsApp session unavailable</AlertTitle>
          <AlertDescription>The gateway did not return a session status.</AlertDescription>
        </Alert>
      </div>
    );
  }

  if (session.status === "ready") {
    return null;
  }

  const qrReady = session.status === "qr_ready";
  return (
    <div className="border-b px-4 py-3">
      <Alert variant={session.status === "failed" ? "destructive" : "default"}>
        <CircleAlert />
        <AlertTitle>
          {qrReady ? "WhatsApp needs to be paired" : `WhatsApp is ${session.status.replaceAll("_", " ")}`}
        </AlertTitle>
        <AlertDescription className="flex flex-wrap items-center justify-between gap-3">
          <span>
            {qrReady
              ? "Scan the QR code from WhatsApp on your phone to connect this session."
              : "Open the OpenWA dashboard to reconnect the session, then refresh this page."}
          </span>
          <span className="flex items-center gap-2">
            {canManage && qrReady && (
              <Button type="button" variant="outline" size="sm" onClick={onShowQR}>
                <QrCode data-icon="inline-start" />
                Show QR
              </Button>
            )}
            <Button type="button" variant="ghost" size="sm" onClick={() => window.location.reload()}>
              <RefreshCw data-icon="inline-start" />
              Refresh
            </Button>
          </span>
        </AlertDescription>
      </Alert>
    </div>
  );
}
