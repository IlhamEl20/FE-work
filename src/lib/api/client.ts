import axios, { type AxiosRequestConfig } from "axios";

import { API_BASE_URL } from "@/config/api-config";

export const AUTH_UNAUTHORIZED_EVENT = "auth:unauthorized";

export interface AuthUser {
  id: string;
  username: string;
  email: string;
  role: string;
  roles: string[];
  permissions: string[];
  is_active: boolean;
  last_login_at?: string | null;
  created_at?: string;
  updated_at?: string;
}

interface AuthUserPayload {
  id: string;
  username: string;
  email: string;
  role?: string;
  roles?: string[];
  permissions?: string[];
  is_active?: boolean;
  last_login_at?: string | null;
  created_at?: string;
  updated_at?: string;
}

interface AuthPayload {
  data: {
    access_token: string;
    token_type: string;
    expires_in: number;
    user: AuthUserPayload;
  };
}

interface MFARequiredPayload {
  data: {
    mfa_required: true;
    challenge_token: string;
    expires_in: number;
  };
}

export type LoginOutcome =
  | { status: "authenticated"; user: AuthUser }
  | { status: "mfa_required"; challengeToken: string; expiresIn: number };

interface ApiErrorPayload {
  error?: {
    code?: string;
    message?: string;
  };
}

export class ApiError extends Error {
  readonly status: number;
  readonly code: string;

  constructor(status: number, code: string, message: string) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
  }
}

let accessToken: string | null = null;
let refreshPromise: Promise<AuthUser | null> | null = null;

const http = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
  timeout: 20_000,
  headers: {
    Accept: "application/json",
    "X-Requested-With": "XMLHttpRequest",
  },
});

http.interceptors.request.use((config) => {
  if (accessToken) {
    config.headers.set("Authorization", `Bearer ${accessToken}`);
  }
  return config;
});

export function getAccessToken(): string | null {
  return accessToken;
}

export function clearAccessToken(): void {
  accessToken = null;
}

function normalizeUser(user: AuthUserPayload): AuthUser {
  return {
    id: user.id,
    username: user.username,
    email: user.email,
    role: user.role ?? user.roles?.[0] ?? "",
    roles: user.roles ?? (user.role ? [user.role] : []),
    permissions: user.permissions ?? [],
    is_active: user.is_active ?? true,
    last_login_at: user.last_login_at ?? null,
    created_at: user.created_at,
    updated_at: user.updated_at,
  };
}

function toApiError(error: unknown): ApiError {
  if (error instanceof ApiError) {
    return error;
  }

  if (axios.isAxiosError(error)) {
    if (error.code === "ECONNABORTED") {
      return new ApiError(0, "TIMEOUT", "The request timed out. Try again.");
    }

    const response = error.response;
    if (!response) {
      return new ApiError(0, "NETWORK_ERROR", "Unable to reach the server. Check your connection and try again.");
    }

    const payload = response.data as ApiErrorPayload | undefined;
    return new ApiError(
      response.status,
      payload?.error?.code ?? "REQUEST_FAILED",
      payload?.error?.message ?? `Request failed with status ${response.status}.`,
    );
  }

  return new ApiError(0, "UNKNOWN_ERROR", "Something went wrong. Try again.");
}

function notifyUnauthorized(): void {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(AUTH_UNAUTHORIZED_EVENT));
  }
}

async function request<T>(config: AxiosRequestConfig, retryOnUnauthorized = true): Promise<T> {
  try {
    const response = await http.request<T>(config);
    return response.data;
  } catch (error) {
    const apiError = toApiError(error);

    if (apiError.status === 401 && retryOnUnauthorized) {
      const user = await refreshSession();
      if (user) {
        return request<T>(config, false);
      }
      clearAccessToken();
      notifyUnauthorized();
      throw new ApiError(401, "UNAUTHORIZED", "Your session has expired. Sign in again.");
    }

    throw apiError;
  }
}

function readAuthPayload(payload: AuthPayload | null | undefined): AuthUser {
  if (!payload?.data?.access_token || !payload.data.user) {
    throw new ApiError(200, "INVALID_RESPONSE", "The server returned an unexpected response.");
  }

  accessToken = payload.data.access_token;
  return normalizeUser(payload.data.user);
}

export async function login(identifier: string, password: string, capToken: string): Promise<LoginOutcome> {
  try {
    const response = await http.post<AuthPayload | MFARequiredPayload>("/api/v1/auth/login", {
      username: identifier,
      password,
      "cap-token": capToken,
    });
    const payload = response.data;
    if ("mfa_required" in payload.data) {
      return {
        status: "mfa_required",
        challengeToken: payload.data.challenge_token,
        expiresIn: payload.data.expires_in,
      };
    }
    return { status: "authenticated", user: readAuthPayload(payload as AuthPayload) };
  } catch (error) {
    throw toApiError(error);
  }
}

export async function completeMFA(challengeToken: string, code: string): Promise<AuthUser> {
  try {
    const response = await http.post<AuthPayload>("/api/v1/auth/mfa/challenge", {
      challenge_token: challengeToken,
      code,
    });
    return readAuthPayload(response.data);
  } catch (error) {
    throw toApiError(error);
  }
}

export async function refreshSession(): Promise<AuthUser | null> {
  refreshPromise ??= (async () => {
    try {
      const response = await http.post<AuthPayload>("/api/v1/auth/refresh");
      return readAuthPayload(response.data);
    } catch (error) {
      const apiError = toApiError(error);
      if (apiError.status === 401) {
        clearAccessToken();
        return null;
      }
      throw apiError;
    }
  })().finally(() => {
    refreshPromise = null;
  });

  return refreshPromise;
}

export async function logout(): Promise<void> {
  try {
    await http.post("/api/v1/auth/logout");
  } catch (error) {
    const apiError = toApiError(error);
    if (apiError.status !== 401) {
      throw apiError;
    }
  } finally {
    clearAccessToken();
  }
}

export async function getCurrentUser(): Promise<AuthUser> {
  const payload = await request<{ data: AuthUserPayload }>({
    method: "GET",
    url: "/api/v1/auth/me",
  });
  return normalizeUser(payload.data);
}

export async function apiRequest<T>(config: AxiosRequestConfig, retryOnUnauthorized = true): Promise<T> {
  return request<T>(config, retryOnUnauthorized);
}
