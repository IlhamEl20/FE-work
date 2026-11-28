import { format, isToday, isYesterday } from "date-fns";

import type { WhatsAppMessage } from "@/lib/api/whatsapp";

export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) {
    return "?";
  }
  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase();
  }
  return `${parts[0][0] ?? ""}${parts[1][0] ?? ""}`.toUpperCase();
}

export function formatChatTime(timestamp?: number): string {
  if (!timestamp) {
    return "";
  }
  const date = new Date(timestamp * 1000);
  if (isToday(date)) {
    return format(date, "HH:mm");
  }
  if (isYesterday(date)) {
    return "Yesterday";
  }
  return format(date, "dd/MM/yy");
}

export function formatMessageTime(timestamp?: number): string {
  if (!timestamp) {
    return "";
  }
  return format(new Date(timestamp * 1000), "HH:mm");
}

export function messageKey(message: WhatsAppMessage): string {
  return message.wa_message_id?.trim() ? message.wa_message_id : message.id;
}

export function mergeMessages(existing: WhatsAppMessage[], incoming: WhatsAppMessage[]): WhatsAppMessage[] {
  const merged = new Map<string, WhatsAppMessage>();
  for (const message of [...existing, ...incoming]) {
    const key = messageKey(message);
    const current = merged.get(key);
    if (!current) {
      merged.set(key, message);
      continue;
    }
    const currentPending = current.status === "pending";
    const nextPending = message.status === "pending";
    if (currentPending && !nextPending) {
      merged.set(key, message);
    } else if (currentPending === nextPending && message.timestamp >= current.timestamp) {
      merged.set(key, message);
    }
  }
  return [...merged.values()].sort((left, right) => {
    if (left.timestamp === right.timestamp) {
      return messageKey(left).localeCompare(messageKey(right));
    }
    return left.timestamp - right.timestamp;
  });
}

export function previewText(message: WhatsAppMessage): string {
  if (message.body?.trim()) {
    return message.body;
  }
  switch (message.type) {
    case "image":
      return "Photo";
    case "video":
      return "Video";
    case "audio":
    case "voice":
      return "Voice message";
    case "document":
      return "Document";
    case "sticker":
      return "Sticker";
    default:
      return "Message";
  }
}

export function isImageMedia(message: WhatsAppMessage): boolean {
  return Boolean(message.media?.has_media && message.media.mime_type?.toLowerCase().startsWith("image/"));
}
