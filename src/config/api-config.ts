function normalizeBaseUrl(value: string): string {
  const trimmed = value.trim().replace(/\/+$/, "");
  if (trimmed && !/^https?:\/\//i.test(trimmed)) {
    return `https://${trimmed}`;
  }
  return trimmed;
}

const configuredApiBaseUrl = process.env.NEXT_PUBLIC_API_BASE_URL?.trim();

export const API_BASE_URL = normalizeBaseUrl(configuredApiBaseUrl ? configuredApiBaseUrl : "http://localhost:8080");

export const LOGIN_PATH = "/auth/v1/login";

export const DASHBOARD_PATH = "/dashboard/default";

export const UNAUTHORIZED_PATH = "/unauthorized";
