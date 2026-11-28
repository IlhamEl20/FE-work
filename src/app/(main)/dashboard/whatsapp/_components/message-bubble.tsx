"use client";

import { useEffect, useState } from "react";

import { cn } from "cn";
import { Check, CheckCheck, CircleAlert, Clock3, Download, FileText, ImageOff } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import {
  createWhatsAppMediaTicket,
  type WhatsAppChatKind,
  type WhatsAppMessage,
  whatsAppAbsoluteUrl,
} from "@/lib/api/whatsapp";

import { formatMessageTime, isImageMedia } from "./utils";

interface MessageBubbleProps {
  message: WhatsAppMessage;
  chatKind: WhatsAppChatKind;
}

function DeliveryStatus({ status }: { status?: string }) {
  if (!status || status === "pending") {
    return <Clock3 className="size-3" aria-label="Pending" />;
  }
  if (status === "failed") {
    return <CircleAlert className="size-3 text-destructive" aria-label="Failed" />;
  }
  if (status === "read") {
    return <CheckCheck className="size-3.5" aria-label="Read" />;
  }
  if (status === "delivered") {
    return <CheckCheck className="size-3.5" aria-label="Delivered" />;
  }
  return <Check className="size-3.5" aria-label="Sent" />;
}

function MessageImage({ message }: { message: WhatsAppMessage }) {
  const [url, setUrl] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setUrl(null);
    setFailed(false);
    if (!message.wa_message_id) {
      setFailed(true);
      return;
    }
    void createWhatsAppMediaTicket(message.chat_id, message.wa_message_id)
      .then((ticket) => {
        if (!cancelled) {
          setUrl(whatsAppAbsoluteUrl(ticket.url));
        }
      })
      .catch(() => {
        if (!cancelled) {
          setFailed(true);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [message.chat_id, message.wa_message_id]);

  if (failed) {
    return (
      <div className="flex items-center gap-2 rounded-md bg-background/50 px-3 py-2 text-xs text-muted-foreground">
        <ImageOff className="size-4" />
        Image unavailable
      </div>
    );
  }
  if (!url) {
    return (
      <div className="flex h-40 w-56 items-center justify-center rounded-md bg-background/50">
        <Spinner className="size-4 text-muted-foreground" />
      </div>
    );
  }
  return (
    <a href={url} target="_blank" rel="noreferrer" className="block overflow-hidden rounded-md">
      <img
        src={url}
        alt={message.media?.file_name ?? "WhatsApp image"}
        loading="lazy"
        className="max-h-80 w-auto max-w-full object-contain"
      />
    </a>
  );
}

function MessageAttachment({ message }: { message: WhatsAppMessage }) {
  const [isDownloading, setIsDownloading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleDownload = async () => {
    if (!message.wa_message_id) {
      setError("Attachment unavailable");
      return;
    }
    setIsDownloading(true);
    setError(null);
    try {
      const ticket = await createWhatsAppMediaTicket(message.chat_id, message.wa_message_id);
      const link = document.createElement("a");
      link.href = whatsAppAbsoluteUrl(ticket.url);
      link.download = message.media?.file_name ?? `whatsapp-${message.wa_message_id}`;
      link.rel = "noopener";
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch {
      setError("Attachment unavailable");
    } finally {
      setIsDownloading(false);
    }
  };

  return (
    <div className="flex min-w-52 flex-col gap-2 rounded-md bg-background/50 p-2.5">
      <div className="flex items-center gap-2">
        <FileText className="size-5 shrink-0 text-muted-foreground" />
        <div className="min-w-0 flex-1">
          <p className="truncate text-xs font-medium">{message.media?.file_name ?? "WhatsApp attachment"}</p>
          <p className="text-[10px] text-muted-foreground">
            {message.media?.mime_type ?? "File"}
            {message.media?.size_bytes ? ` · ${Math.ceil(message.media.size_bytes / 1024)} KB` : ""}
          </p>
        </div>
        <Button
          type="button"
          variant="ghost"
          size="icon-xs"
          onClick={() => void handleDownload()}
          disabled={isDownloading}
          aria-label="Download attachment"
        >
          {isDownloading ? <Spinner className="size-3" /> : <Download className="size-3.5" />}
        </Button>
      </div>
      {error && <p className="text-[10px] text-destructive">{error}</p>}
    </div>
  );
}

export function MessageBubble({ message, chatKind }: MessageBubbleProps) {
  const outgoing = message.direction === "outgoing";
  const showSender = !outgoing && chatKind === "group" && Boolean(message.sender_name);
  const hasImage = isImageMedia(message);
  const hasAttachment = Boolean(message.media?.has_media) && !hasImage;
  const deleted = message.type === "revoked";

  return (
    <div className={cn("flex w-full", outgoing ? "justify-end" : "justify-start")}>
      <div
        className={cn(
          "flex min-w-0 max-w-[85%] flex-col gap-1 rounded-2xl px-3 py-2 text-sm shadow-sm sm:max-w-[75%]",
          outgoing ? "rounded-br-md bg-primary text-primary-foreground" : "rounded-bl-md bg-muted text-foreground",
          message.status === "failed" && "ring-1 ring-destructive/40",
        )}
      >
        {showSender && <span className="text-[11px] font-medium opacity-80">{message.sender_name}</span>}
        {hasImage && <MessageImage message={message} />}
        {hasAttachment && <MessageAttachment message={message} />}
        {deleted ? (
          <p className="text-xs italic opacity-80">This message was deleted</p>
        ) : message.body?.trim() ? (
          <p className="wrap-break-word whitespace-pre-wrap">{message.body}</p>
        ) : null}
        <span
          className={cn(
            "flex items-center justify-end gap-1 text-[10px]",
            outgoing ? "text-primary-foreground/70" : "text-muted-foreground",
          )}
        >
          {formatMessageTime(message.timestamp)}
          {outgoing && <DeliveryStatus status={message.status} />}
        </span>
      </div>
    </div>
  );
}
