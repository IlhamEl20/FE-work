import { apiRequest } from "./client";

export type WhatsAppBroadcastStatus = "PENDING" | "RUNNING" | "FINISHED" | "PARTIAL" | "CANCELLED";
export type WhatsAppMessageStatus = "PENDING" | "SENDING" | "SENT" | "FAILED" | "UNKNOWN" | "CANCELLED";

export interface WhatsAppStatus {
  configured: boolean;
  max_recipients: number;
}

export interface WhatsAppTemplate {
  id: string;
  name: string;
  content: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface WhatsAppTemplateInput {
  name: string;
  content: string;
  is_active: boolean;
}

export interface WhatsAppTemplatePreview {
  rendered: string;
  placeholders: string[];
  missing_variables: string[];
}

export interface WhatsAppRecipientInput {
  phone: string;
  variables: Record<string, string>;
}

export interface WhatsAppBroadcast {
  id: string;
  template_id?: string;
  media_id?: string;
  status: WhatsAppBroadcastStatus;
  total: number;
  pending_count: number;
  sent_count: number;
  failed_count: number;
  unknown_count: number;
  cancelled_count: number;
  created_at: string;
  updated_at: string;
  started_at?: string;
  finished_at?: string;
  cancelled_at?: string;
}

export interface WhatsAppBroadcastMessage {
  id: string;
  broadcast_id: string;
  phone: string;
  chat_id: string;
  variables?: Record<string, unknown>;
  rendered_content?: string;
  status: WhatsAppMessageStatus;
  delivery_status?: string;
  error_reason?: string;
  sent_at?: string;
  created_at: string;
  updated_at: string;
}

export interface WhatsAppBroadcastList {
  data: WhatsAppBroadcast[];
  meta: {
    page: number;
    limit: number;
    total: number;
  };
}

export async function getWhatsAppStatus(): Promise<WhatsAppStatus> {
  const payload = await apiRequest<{ data: WhatsAppStatus }>({
    method: "GET",
    url: "/api/v1/admin/whatsapp/status",
  });
  return payload.data;
}

export async function listWhatsAppTemplates(): Promise<WhatsAppTemplate[]> {
  const payload = await apiRequest<{ data: WhatsAppTemplate[] }>({
    method: "GET",
    url: "/api/v1/admin/whatsapp/templates",
  });
  return payload.data;
}

export async function createWhatsAppTemplate(input: WhatsAppTemplateInput): Promise<WhatsAppTemplate> {
  const payload = await apiRequest<{ data: WhatsAppTemplate }>({
    method: "POST",
    url: "/api/v1/admin/whatsapp/templates",
    data: input,
  });
  return payload.data;
}

export async function updateWhatsAppTemplate(id: string, input: WhatsAppTemplateInput): Promise<WhatsAppTemplate> {
  const payload = await apiRequest<{ data: WhatsAppTemplate }>({
    method: "PUT",
    url: `/api/v1/admin/whatsapp/templates/${id}`,
    data: input,
  });
  return payload.data;
}

export async function deleteWhatsAppTemplate(id: string): Promise<void> {
  await apiRequest<void>({
    method: "DELETE",
    url: `/api/v1/admin/whatsapp/templates/${id}`,
  });
}

export async function previewWhatsAppTemplate(
  id: string,
  variables: Record<string, string>,
): Promise<WhatsAppTemplatePreview> {
  const payload = await apiRequest<{ data: WhatsAppTemplatePreview }>({
    method: "POST",
    url: `/api/v1/admin/whatsapp/templates/${id}/preview`,
    data: { variables },
  });
  return payload.data;
}

export async function listWhatsAppBroadcasts(
  params: { page?: number; limit?: number; status?: string } = {},
): Promise<WhatsAppBroadcastList> {
  const payload = await apiRequest<WhatsAppBroadcastList>({
    method: "GET",
    url: "/api/v1/admin/whatsapp/broadcasts",
    params,
  });
  return payload;
}

export async function createWhatsAppBroadcast(input: {
  template_id: string;
  recipients: WhatsAppRecipientInput[];
}): Promise<WhatsAppBroadcast> {
  const payload = await apiRequest<{ data: WhatsAppBroadcast }>({
    method: "POST",
    url: "/api/v1/admin/whatsapp/broadcasts",
    data: input,
  });
  return payload.data;
}

export async function getWhatsAppBroadcast(id: string): Promise<{
  broadcast: WhatsAppBroadcast;
  recipients: WhatsAppBroadcastMessage[];
}> {
  const payload = await apiRequest<{
    data: { broadcast: WhatsAppBroadcast; recipients: WhatsAppBroadcastMessage[] };
  }>({
    method: "GET",
    url: `/api/v1/admin/whatsapp/broadcasts/${id}`,
  });
  return payload.data;
}

export async function cancelWhatsAppBroadcast(id: string): Promise<WhatsAppBroadcast> {
  const payload = await apiRequest<{ data: WhatsAppBroadcast }>({
    method: "POST",
    url: `/api/v1/admin/whatsapp/broadcasts/${id}/cancel`,
  });
  return payload.data;
}

export async function retryWhatsAppBroadcast(id: string): Promise<WhatsAppBroadcast> {
  const payload = await apiRequest<{ data: WhatsAppBroadcast }>({
    method: "POST",
    url: `/api/v1/admin/whatsapp/broadcasts/${id}/retry`,
  });
  return payload.data;
}
