"use client";

import { type ReactNode, useCallback, useEffect, useState } from "react";

import { CircleAlert, MessageCircle, RefreshCw } from "lucide-react";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ApiError } from "@/lib/api/client";
import { getWhatsAppStatus, type WhatsAppStatus } from "@/lib/api/whatsapp";

import { BroadcastsPanel } from "./broadcasts-panel";
import { TemplatesPanel } from "./templates-panel";

export function WhatsAppWorkspace() {
  const [status, setStatus] = useState<WhatsAppStatus | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const load = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      setStatus(await getWhatsAppStatus());
    } catch (cause) {
      setError(cause instanceof ApiError ? cause.message : "Unable to load WhatsApp status.");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  let body: ReactNode = null;
  if (isLoading && !status) {
    body = (
      <div className="flex min-h-64 items-center justify-center">
        <Spinner className="text-muted-foreground size-6" />
      </div>
    );
  } else if (error) {
    body = (
      <Alert variant="destructive">
        <CircleAlert />
        <AlertTitle>Status WhatsApp gagal dimuat</AlertTitle>
        <AlertDescription className="flex flex-col gap-3">
          <span>{error}</span>
          <Button size="sm" variant="outline" onClick={() => void load()}>
            Try again
          </Button>
        </AlertDescription>
      </Alert>
    );
  } else if (status?.configured) {
    body = (
      <Tabs defaultValue="templates">
        <TabsList>
          <TabsTrigger value="templates">Templates</TabsTrigger>
          <TabsTrigger value="broadcasts">Broadcasts</TabsTrigger>
        </TabsList>
        <TabsContent value="templates">
          <TemplatesPanel />
        </TabsContent>
        <TabsContent value="broadcasts">
          <BroadcastsPanel maxRecipients={status.max_recipients} />
        </TabsContent>
      </Tabs>
    );
  } else {
    body = (
      <Alert>
        <CircleAlert />
        <AlertTitle>WhatsApp gateway belum aktif</AlertTitle>
        <AlertDescription>
          Aktifkan <code className="font-mono">WHATSAPP_ENABLED=true</code> dan lengkapi konfigurasi OpenWA di backend
          sebelum memakai template atau broadcast.
        </AlertDescription>
      </Alert>
    );
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="flex flex-col gap-1">
          <div className="flex items-center gap-2">
            <MessageCircle className="text-muted-foreground size-6" />
            <h1 className="text-3xl leading-none tracking-tight">WhatsApp</h1>
          </div>
          <p className="text-muted-foreground text-sm">
            Kelola template pesan dan broadcast WhatsApp dari satu tempat.
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={() => void load()} disabled={isLoading}>
          {isLoading ? <Spinner /> : <RefreshCw data-icon="inline-start" />}
          Refresh
        </Button>
      </div>

      {body}
    </div>
  );
}
