import { API_BASE_URL } from "@/config/api-config";

import { apiRequest } from "./client";

export type FileManagerItemType = "file" | "folder";
export type FileManagerSort = "updated_at" | "name" | "size";
export type FileManagerOrder = "asc" | "desc";

export interface FileManagerOwner {
  id: string;
  username: string;
}

export interface FileManagerOwnerSpace extends FileManagerOwner {
  file_count: number;
  folder_count: number;
}

export interface FileManagerBreadcrumb {
  id: string | null;
  name: string;
}

export interface FileManagerFolder {
  id: string;
  owner_id?: string;
  owner?: string;
  parent_id: string | null;
  name: string;
  starred: boolean;
  created_at: string;
  updated_at: string;
  file_count: number;
  folder_count: number;
  total_size_bytes: number;
  shared: boolean;
}

export interface FileManagerFile {
  id: string;
  owner_id?: string;
  owner?: string;
  folder_id: string | null;
  name: string;
  content_type: string;
  size_bytes: number;
  starred: boolean;
  created_at: string;
  updated_at: string;
  shared: boolean;
  download_url?: string;
}

export interface FileManagerPagination {
  limit: number;
  offset: number;
  total: number;
}

export interface FileManagerItems {
  owner?: FileManagerOwner;
  folder?: FileManagerFolder;
  breadcrumb: FileManagerBreadcrumb[];
  folders: FileManagerFolder[];
  files: FileManagerFile[];
  pagination: FileManagerPagination;
}

export interface FileManagerListParams {
  folderId?: string | null;
  ownerId?: string | null;
  query?: string;
  type?: "all" | FileManagerItemType;
  starred?: boolean;
  shared?: boolean;
  sort?: FileManagerSort;
  order?: FileManagerOrder;
  limit?: number;
  offset?: number;
}

export interface TrashItem {
  id: string;
  type: FileManagerItemType;
  name: string;
  size_bytes: number;
  file_count: number;
  folder_count: number;
  deleted_at: string;
}

export interface TrashList {
  items: TrashItem[];
  pagination: FileManagerPagination;
}

export interface FileManagerShare {
  id: string;
  type: FileManagerItemType;
  target_name?: string;
  share_url?: string;
  has_password: boolean;
  allow_upload: boolean;
  upload_max_mb?: number;
  upload_total_mb?: number;
  expires_at: string | null;
  created_at: string;
}

export interface ShareInput {
  password?: string;
  expires_in_days?: number;
  allow_upload?: boolean;
}

export interface PublicShareFile {
  type: "file";
  name: string;
  owner: string;
  expires_at: string | null;
  requires_password: boolean;
  download_url: string;
  size_bytes: number;
  content_type: string;
}

export interface PublicShareFolder {
  type: "folder";
  name: string;
  owner: string;
  expires_at: string | null;
  requires_password: boolean;
  allow_upload?: boolean;
  upload_max_mb?: number;
  upload_total_mb?: number;
  breadcrumb?: FileManagerBreadcrumb[];
  folders?: FileManagerFolder[];
  files?: FileManagerFile[];
  pagination: FileManagerPagination;
}

export type PublicShareData = PublicShareFile | PublicShareFolder;

function paramsFromList(params: FileManagerListParams): Record<string, string | number | boolean> {
  const query: Record<string, string | number | boolean> = {};
  if (params.folderId) query.folder_id = params.folderId;
  if (params.ownerId) query.owner_id = params.ownerId;
  if (params.query?.trim()) query.q = params.query.trim();
  if (params.type && params.type !== "all") query.type = params.type;
  if (params.starred) query.starred = true;
  if (params.shared) query.shared = true;
  if (params.sort) query.sort = params.sort;
  if (params.order) query.order = params.order;
  if (typeof params.limit === "number") query.limit = params.limit;
  if (typeof params.offset === "number") query.offset = params.offset;
  return query;
}

export async function listFileManagerItems(params: FileManagerListParams = {}): Promise<FileManagerItems> {
  const payload = await apiRequest<{ data: FileManagerItems }>({
    method: "GET",
    url: "/api/v1/file-manager/items",
    params: paramsFromList(params),
  });
  return payload.data;
}

export async function listFileManagerOwners(): Promise<FileManagerOwnerSpace[]> {
  const payload = await apiRequest<{ data: FileManagerOwnerSpace[] }>({
    method: "GET",
    url: "/api/v1/file-manager/owners",
  });
  return payload.data;
}

export async function createFileManagerFolder(name: string, parentId?: string | null): Promise<FileManagerFolder> {
  const payload = await apiRequest<{ data: FileManagerFolder }>({
    method: "POST",
    url: "/api/v1/file-manager/folders",
    data: { name, parent_id: parentId ?? "" },
  });
  return payload.data;
}

export async function updateFileManagerFolder(
  id: string,
  input: { name?: string; parent_id?: string; starred?: boolean },
): Promise<FileManagerFolder> {
  const payload = await apiRequest<{ data: FileManagerFolder }>({
    method: "PATCH",
    url: `/api/v1/file-manager/folders/${id}`,
    data: input,
  });
  return payload.data;
}

export async function trashFileManagerFolder(id: string): Promise<void> {
  await apiRequest<void>({ method: "DELETE", url: `/api/v1/file-manager/folders/${id}` });
}

export interface UploadProgress {
  percent: number;
  bytesPerSecond: number;
}

interface UploadProgressEvent {
  loaded: number;
  total?: number;
  rate?: number;
}

export function createUploadProgressHandler(onProgress?: (progress: UploadProgress) => void) {
  let lastLoaded = 0;
  let lastTime = performance.now();
  let smoothedRate = 0;

  return (event: UploadProgressEvent) => {
    if (!onProgress || !event.total) {
      return;
    }
    const now = performance.now();
    const elapsed = (now - lastTime) / 1000;
    const delta = Math.max(event.loaded - lastLoaded, 0);
    let bytesPerSecond = event.rate ?? 0;
    if (bytesPerSecond <= 0 && elapsed > 0) {
      bytesPerSecond = delta / elapsed;
    }
    smoothedRate = smoothedRate > 0 ? smoothedRate * 0.7 + bytesPerSecond * 0.3 : bytesPerSecond;
    lastLoaded = event.loaded;
    lastTime = now;
    onProgress({
      percent: Math.round((event.loaded / event.total) * 100),
      bytesPerSecond: smoothedRate,
    });
  };
}

export async function uploadFileManagerFile(
  file: File,
  folderId?: string | null,
  onProgress?: (progress: UploadProgress) => void,
): Promise<FileManagerFile> {
  const data = new FormData();
  data.append("file", file);
  if (folderId) data.append("folder_id", folderId);

  const payload = await apiRequest<{ data: FileManagerFile }>({
    method: "POST",
    url: "/api/v1/file-manager/files",
    data,
    timeout: 2 * 60_000,
    onUploadProgress: createUploadProgressHandler(onProgress),
  });
  return payload.data;
}

export async function getFileManagerFile(id: string): Promise<FileManagerFile> {
  const payload = await apiRequest<{ data: FileManagerFile }>({
    method: "GET",
    url: `/api/v1/file-manager/files/${id}`,
  });
  return payload.data;
}

export async function updateFileManagerFile(
  id: string,
  input: { name?: string; folder_id?: string; starred?: boolean },
): Promise<FileManagerFile> {
  const payload = await apiRequest<{ data: FileManagerFile }>({
    method: "PATCH",
    url: `/api/v1/file-manager/files/${id}`,
    data: input,
  });
  return payload.data;
}

export async function trashFileManagerFile(id: string): Promise<void> {
  await apiRequest<void>({ method: "DELETE", url: `/api/v1/file-manager/files/${id}` });
}

export async function deleteFileManagerFilePermanently(id: string): Promise<void> {
  await apiRequest<void>({ method: "DELETE", url: `/api/v1/file-manager/files/${id}/permanent` });
}

export async function downloadFileManagerFile(id: string): Promise<Blob> {
  return apiRequest<Blob>({
    method: "GET",
    url: `/api/v1/file-manager/files/${id}/download`,
    responseType: "blob",
  });
}

export async function fetchFileManagerFileContent(id: string, signal?: AbortSignal): Promise<ArrayBuffer> {
  return apiRequest<ArrayBuffer>({
    method: "GET",
    url: `/api/v1/file-manager/files/${id}/download`,
    responseType: "arraybuffer",
    signal,
  });
}

export interface FilePreviewTicket {
  preview_url: string;
  expires_at: string;
}

export async function createFileManagerPreviewTicket(id: string, signal?: AbortSignal): Promise<FilePreviewTicket> {
  const payload = await apiRequest<{ data: FilePreviewTicket }>({
    method: "POST",
    url: `/api/v1/file-manager/files/${id}/preview-ticket`,
    signal,
  });
  return payload.data;
}

export async function listFileManagerTrash(
  params: { kind?: FileManagerItemType; ownerId?: string | null; limit?: number; offset?: number } = {},
): Promise<TrashList> {
  const query: Record<string, string | number> = {};
  if (params.kind) query.kind = params.kind;
  if (params.ownerId) query.owner_id = params.ownerId;
  if (typeof params.limit === "number") query.limit = params.limit;
  if (typeof params.offset === "number") query.offset = params.offset;
  const payload = await apiRequest<{ data: TrashList }>({
    method: "GET",
    url: "/api/v1/file-manager/trash",
    params: query,
  });
  return payload.data;
}

export async function restoreFileManagerTrash(type: FileManagerItemType, id: string): Promise<void> {
  await apiRequest<void>({
    method: "POST",
    url: `/api/v1/file-manager/trash/${type}/${id}/restore`,
  });
}

export async function purgeFileManagerTrash(type: FileManagerItemType, id: string): Promise<void> {
  await apiRequest<void>({
    method: "DELETE",
    url: `/api/v1/file-manager/trash/${type}/${id}`,
  });
}

export async function getFileManagerShare(type: FileManagerItemType, id: string): Promise<FileManagerShare> {
  const payload = await apiRequest<{ data: FileManagerShare }>({
    method: "GET",
    url: `/api/v1/file-manager/${type}/${id}/share`,
  });
  return payload.data;
}

export async function createFileManagerShare(
  type: FileManagerItemType,
  id: string,
  input: ShareInput,
): Promise<FileManagerShare> {
  const payload = await apiRequest<{ data: FileManagerShare }>({
    method: "POST",
    url: `/api/v1/file-manager/${type}/${id}/share`,
    data: input,
  });
  return payload.data;
}

export async function revokeFileManagerShare(type: FileManagerItemType, id: string): Promise<void> {
  await apiRequest<void>({
    method: "DELETE",
    url: `/api/v1/file-manager/${type}/${id}/share`,
  });
}

export function resolveApiUrl(path: string): string {
  if (/^https?:\/\//i.test(path)) {
    return path;
  }
  return `${API_BASE_URL}${path.startsWith("/") ? path : `/${path}`}`;
}
