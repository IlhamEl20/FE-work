import { API_BASE_URL } from "@/config/api-config";

import { apiRequest } from "./client";

export type WhatsAppChatKind = "individual" | "group";

export interface WhatsAppSession {
  status: string;
  phone?: string;
  push_name?: string;
  connected_at?: string;
  last_active?: string;
  engine_loaded: boolean;
  restriction?: unknown;
}

export interface WhatsAppQR {
  qr_code: string;
  status: string;
}

export interface WhatsAppChat {
  id: string;
  name: string;
  phone?: string;
  kind: WhatsAppChatKind;
  is_group: boolean;
  unread_count: number;
  timestamp: number;
  last_message?: string;
  last_message_type?: string;
  archived: boolean;
  pinned: boolean;
  muted: boolean;
}

export interface WhatsAppMedia {
  mime_type?: string;
  file_name?: string;
  size_bytes?: number;
  has_media: boolean;
}

export interface WhatsAppMessage {
  id: string;
  wa_message_id?: string;
  chat_id: string;
  sender_id?: string;
  sender_name?: string;
  body?: string;
  type: string;
  direction: "incoming" | "outgoing";
  status?: string;
  timestamp: number;
  created_at?: string;
  media?: WhatsAppMedia;
}

export interface WhatsAppMessagePage {
  messages: WhatsAppMessage[];
  next_cursor?: string;
  has_more: boolean;
  total: number;
}

export interface WhatsAppSendResult {
  chat_id: string;
  message_id?: string;
  timestamp: number;
  status: string;
}

export interface WhatsAppTicket {
  ticket: string;
  expires_at: string;
  url: string;
}

export interface WhatsAppInboxEvent {
  type: string;
  chat_id?: string;
  message?: WhatsAppMessage;
  message_id?: string;
  status?: string;
  session?: WhatsAppSession;
  qr_code?: string;
  timestamp: string;
}

interface DataResponse<T> {
  data: T;
}

interface ListResponse<T> {
  data: T[];
  meta?: {
    limit?: number;
    offset?: number;
    count?: number;
  };
}

const INBOX_PATH = "/api/v1/whatsapp-inbox";

function chatPath(chatId: string): string {
  return `${INBOX_PATH}/chats/${encodeURIComponent(chatId)}`;
}

export async function getWhatsAppSession(): Promise<WhatsAppSession> {
  const payload = await apiRequest<DataResponse<WhatsAppSession>>({
    method: "GET",
    url: `${INBOX_PATH}/session`,
  });
  return payload.data;
}

export async function getWhatsAppQR(): Promise<WhatsAppQR> {
  const payload = await apiRequest<DataResponse<WhatsAppQR>>({
    method: "GET",
    url: `${INBOX_PATH}/session/qr`,
  });
  return payload.data;
}

export async function listWhatsAppChats(limit = 1000, offset = 0): Promise<WhatsAppChat[]> {
  const payload = await apiRequest<ListResponse<WhatsAppChat>>({
    method: "GET",
    url: `${INBOX_PATH}/chats`,
    params: { limit, offset },
  });
  return payload.data;
}

export async function listWhatsAppMessages(
  chatId: string,
  options: { limit?: number; cursor?: string } = {},
): Promise<WhatsAppMessagePage> {
  const payload = await apiRequest<DataResponse<WhatsAppMessagePage>>({
    method: "GET",
    url: `${chatPath(chatId)}/messages`,
    params: {
      limit: options.limit ?? 50,
      cursor: options.cursor ?? undefined,
    },
  });
  return payload.data;
}

export async function sendWhatsAppText(
  chatId: string,
  text: string,
  idempotencyKey: string,
): Promise<WhatsAppSendResult> {
  const payload = await apiRequest<DataResponse<WhatsAppSendResult>>({
    method: "POST",
    url: `${chatPath(chatId)}/messages`,
    data: { text },
    headers: { "Idempotency-Key": idempotencyKey },
  });
  return payload.data;
}

export async function markWhatsAppChatRead(chatId: string, messageIds?: string[]): Promise<boolean> {
  const payload = await apiRequest<DataResponse<{ success: boolean }>>({
    method: "POST",
    url: `${chatPath(chatId)}/read`,
    data: messageIds && messageIds.length > 0 ? { message_ids: messageIds } : {},
  });
  return payload.data.success;
}

export async function createWhatsAppMediaTicket(chatId: string, messageId: string): Promise<WhatsAppTicket> {
  const payload = await apiRequest<DataResponse<WhatsAppTicket>>({
    method: "POST",
    url: `${INBOX_PATH}/media-ticket`,
    data: { chat_id: chatId, message_id: messageId },
  });
  return payload.data;
}

export async function createWhatsAppEventsTicket(): Promise<WhatsAppTicket> {
  const payload = await apiRequest<DataResponse<WhatsAppTicket>>({
    method: "POST",
    url: `${INBOX_PATH}/events-ticket`,
  });
  return payload.data;
}

export function whatsAppAbsoluteUrl(path: string): string {
  if (/^https?:\/\//i.test(path)) {
    return path;
  }
  return `${API_BASE_URL}${path.startsWith("/") ? path : `/${path}`}`;
}
