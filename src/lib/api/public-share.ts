import axios from "axios";

import { API_BASE_URL } from "@/config/api-config";

import type { PublicShareData } from "./file-manager";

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
    return response.data.data;
  } catch (error) {
    throw toPublicShareError(error);
  }
}

export async function unlockPublicShare(
  token: string,
  password: string,
): Promise<{ access_token: string; expires_in: number }> {
  try {
    const response = await publicHttp.post<{ data: { access_token: string; expires_in: number } }>(
      `/api/v1/public/shares/${encodeURIComponent(token)}/unlock`,
      { password },
    );
    return response.data.data;
  } catch (error) {
    throw toPublicShareError(error);
  }
}
