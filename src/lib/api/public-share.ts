import axios from "axios";

import { API_BASE_URL } from "@/config/api-config";

import { normalizePublicShare } from "../public-share-normalize";
import {
  createUploadProgressHandler,
  type FileManagerFile,
  type PublicShareData,
  type UploadProgress,
} from "./file-manager";

interface ApiErrorPayload {
  error?: {
    code?: string;
    message?: string;
  };
}

export class PublicShareError extends Error {
  readonly status: number;
  readonly code: string;

  constructor(status: number, code: string, message: string) {
    super(message);
    this.name = "PublicShareError";
    this.status = status;
    this.code = code;
  }
}

const publicHttp = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
  timeout: 20_000,
  headers: {
    Accept: "application/json",
  },
});

function toPublicShareError(error: unknown): PublicShareError {
  if (error instanceof PublicShareError) {
    return error;
  }
  if (axios.isAxiosError(error)) {
    if (error.code === "ECONNABORTED") {
      return new PublicShareError(0, "TIMEOUT", "The request timed out. Try again.");
    }
    const response = error.response;
    if (!response) {
      return new PublicShareError(
        0,
        "NETWORK_ERROR",
        "Unable to reach the server. Check your connection and try again.",
      );
    }
    const payload = response.data as ApiErrorPayload | undefined;
    return new PublicShareError(
      response.status,
      payload?.error?.code ?? "REQUEST_FAILED",
      payload?.error?.message ?? `Request failed with status ${response.status}.`,
    );
  }
  return new PublicShareError(0, "UNKNOWN_ERROR", "Something went wrong. Try again.");
}

export async function getPublicShare(
  token: string,
  parentId?: string | null,
  signal?: AbortSignal,
): Promise<PublicShareData> {
  try {
    const response = await publicHttp.get<{ data: PublicShareData }>(
      `/api/v1/public/shares/${encodeURIComponent(token)}`,
      {
        params: parentId ? { parent_id: parentId } : undefined,
        signal,
      },
    );
    return normalizePublicShare(response.data.data);
  } catch (error) {
    throw toPublicShareError(error);
  }
}

export function getPublicSharePreviewUrl(token: string, fileId?: string): string {
  const encodedToken = encodeURIComponent(token);
  if (fileId) {
    return `/api/v1/public/shares/${encodedToken}/files/${encodeURIComponent(fileId)}/preview`;
  }
  return `/api/v1/public/shares/${encodedToken}/preview`;
}

export async function fetchPublicShareFileContent(
  token: string,
  fileId?: string,
  signal?: AbortSignal,
): Promise<ArrayBuffer> {
  const encodedToken = encodeURIComponent(token);
  const url = fileId
    ? `/api/v1/public/shares/${encodedToken}/files/${encodeURIComponent(fileId)}/download`
    : `/api/v1/public/shares/${encodedToken}/download`;

  try {
    const response = await publicHttp.get<ArrayBuffer>(url, {
      responseType: "arraybuffer",
      signal,
    });
    return response.data;
  } catch (error) {
    throw toPublicShareError(error);
  }
}

export async function unlockPublicShare(
  token: string,
  password: string,
  capToken: string,
): Promise<{ access_token: string; expires_in: number }> {
  try {
    const response = await publicHttp.post<{ data: { access_token: string; expires_in: number } }>(
      `/api/v1/public/shares/${encodeURIComponent(token)}/unlock`,
      { password, "cap-token": capToken },
    );
    return response.data.data;
  } catch (error) {
    throw toPublicShareError(error);
  }
}

export async function uploadPublicShareFile(
  token: string,
  file: File,
  parentId?: string | null,
  onProgress?: (progress: UploadProgress) => void,
): Promise<FileManagerFile> {
  const data = new FormData();
  data.append("file", file);
  if (parentId) {
    data.append("parent_id", parentId);
  }
  try {
    const response = await publicHttp.post<{ data: FileManagerFile }>(
      `/api/v1/public/shares/${encodeURIComponent(token)}/files`,
      data,
      {
        timeout: 2 * 60_000,
        onUploadProgress: createUploadProgressHandler(onProgress),
      },
    );
    return response.data.data;
  } catch (error) {
    throw toPublicShareError(error);
  }
}
