import { apiRequest } from "./client";

export interface MFAStatus {
  enabled: boolean;
  enabled_at?: string | null;
  recovery_codes_remaining: number;
}

export interface MFASetup {
  secret: string;
  otpauth_url: string;
}

interface MFACodesResponse {
  recovery_codes: string[];
}

export async function getMFAStatus(): Promise<MFAStatus> {
  const payload = await apiRequest<{ data: MFAStatus }>({
    method: "GET",
    url: "/api/v1/auth/mfa/status",
  });
  return payload.data;
}

export async function setupMFA(password: string): Promise<MFASetup> {
  const payload = await apiRequest<{ data: MFASetup }>({
    method: "POST",
    url: "/api/v1/auth/mfa/setup",
    data: { password },
  });
  return payload.data;
}

export async function verifyMFA(code: string): Promise<string[]> {
  const payload = await apiRequest<{ data: MFACodesResponse }>({
    method: "POST",
    url: "/api/v1/auth/mfa/verify",
    data: { code },
  });
  return payload.data.recovery_codes;
}

export async function disableMFA(password: string, code: string): Promise<void> {
  await apiRequest<void>({
    method: "POST",
    url: "/api/v1/auth/mfa/disable",
    data: { password, code },
  });
}

export async function regenerateRecoveryCodes(password: string): Promise<string[]> {
  const payload = await apiRequest<{ data: MFACodesResponse }>({
    method: "POST",
    url: "/api/v1/auth/mfa/recovery-codes",
    data: { password },
  });
  return payload.data.recovery_codes;
}
