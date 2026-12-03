"use client";

import { useCallback, useEffect, useState } from "react";

import { useRouter } from "next/navigation";

import { CircleAlert, Copy, KeyRound, ShieldCheck, ShieldOff } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { toast } from "sonner";

import { useAuth } from "@/components/auth/auth-provider";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp";
import { Spinner } from "@/components/ui/spinner";
import { LOGIN_PATH } from "@/config/api-config";
import { ApiError } from "@/lib/api/client";
import {
  disableMFA,
  getMFAStatus,
  type MFASetup,
  type MFAStatus,
  regenerateRecoveryCodes,
  setupMFA,
  verifyMFA,
} from "@/lib/api/mfa";

type SetupStep = "password" | "verify" | "codes";
type ActionDialog = "disable" | "regenerate" | null;

function parseClientError(cause: unknown, fallback: string): string {
  return cause instanceof ApiError ? cause.message : fallback;
}

function RecoveryCodeList({ codes }: { codes: string[] }) {
  const copyCodes = async () => {
    try {
      await navigator.clipboard.writeText(codes.join("\n"));
      toast.success("Recovery codes copied");
    } catch {
      toast.error("Copy failed. Save the codes manually.");
    }
  };

  return (
    <div className="flex flex-col gap-3">
      <Alert>
        <ShieldCheck />
        <AlertTitle>Save these recovery codes now</AlertTitle>
        <AlertDescription>
          Each code can be used once. They will not be shown again after you close this dialog.
        </AlertDescription>
      </Alert>
      <div className="bg-muted/30 grid grid-cols-2 gap-2 rounded-lg border p-3 font-mono text-xs">
        {codes.map((code) => (
          <span key={code}>{code}</span>
        ))}
      </div>
      <Button type="button" variant="outline" onClick={() => void copyCodes()}>
        <Copy data-icon="inline-start" />
        Copy all codes
      </Button>
    </div>
  );
}

export function MFACard() {
  const router = useRouter();
  const { logout } = useAuth();
  const [status, setStatus] = useState<MFAStatus | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [unavailable, setUnavailable] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [setupOpen, setSetupOpen] = useState(false);
  const [setupStep, setSetupStep] = useState<SetupStep>("password");
  const [setup, setSetup] = useState<MFASetup | null>(null);
  const [recoveryCodes, setRecoveryCodes] = useState<string[]>([]);
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [actionDialog, setActionDialog] = useState<ActionDialog>(null);
  const [actionCode, setActionCode] = useState("");
  const [isBusy, setIsBusy] = useState(false);

  const loadStatus = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const next = await getMFAStatus();
      setStatus(next);
      setUnavailable(false);
    } catch (cause) {
      if (cause instanceof ApiError && cause.status === 503) {
        setUnavailable(true);
      } else {
        setError(parseClientError(cause, "Unable to load MFA status."));
      }
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadStatus();
  }, [loadStatus]);

  const resetSetup = () => {
    setError(null);
    setSetupStep("password");
    setSetup(null);
    setRecoveryCodes([]);
    setPassword("");
    setCode("");
    setIsBusy(false);
  };

  const closeSetup = () => {
    setSetupOpen(false);
    resetSetup();
  };

  const startSetup = async () => {
    if (!password || isBusy) {
      return;
    }
    setIsBusy(true);
    setError(null);
    try {
      const nextSetup = await setupMFA(password);
      setSetup(nextSetup);
      setPassword("");
      setSetupStep("verify");
    } catch (cause) {
      setError(parseClientError(cause, "Unable to start MFA setup."));
    } finally {
      setIsBusy(false);
    }
  };

  const confirmSetup = async () => {
    if (code.length !== 6 || isBusy) {
      return;
    }
    setIsBusy(true);
    setError(null);
    try {
      const codes = await verifyMFA(code);
      setRecoveryCodes(codes);
      setSetupStep("codes");
      await loadStatus();
    } catch (cause) {
      setError(parseClientError(cause, "Unable to verify the authenticator code."));
    } finally {
      setIsBusy(false);
    }
  };

  const confirmAction = async () => {
    if (isBusy) {
      return;
    }
    if (actionDialog === "disable" && (!password || !actionCode)) {
      return;
    }
    if (actionDialog === "regenerate" && !password) {
      return;
    }
    setIsBusy(true);
    setError(null);
    try {
      if (actionDialog === "disable") {
        await disableMFA(password, actionCode);
        toast.success("Two-factor authentication disabled");
        setActionDialog(null);
        setPassword("");
        setActionCode("");
        await logout();
        router.replace(LOGIN_PATH);
        return;
      }
      if (actionDialog === "regenerate") {
        const codes = await regenerateRecoveryCodes(password);
        setRecoveryCodes(codes);
        setActionDialog(null);
        setPassword("");
        setSetupStep("codes");
        setSetupOpen(true);
        await loadStatus();
      }
    } catch (cause) {
      setError(parseClientError(cause, "Unable to update two-factor authentication."));
    } finally {
      setIsBusy(false);
    }
  };

  if (unavailable) {
    return null;
  }

  return (
    <>
      <Card>
        <CardHeader>
          <div className="flex items-start justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3">
              <div className="bg-muted text-muted-foreground flex size-9 shrink-0 items-center justify-center rounded-lg">
                <KeyRound className="size-4" />
              </div>
              <div className="min-w-0">
                <CardTitle className="text-base">Two-factor authentication</CardTitle>
                <CardDescription>Protect your account with an authenticator app.</CardDescription>
              </div>
            </div>
            <Badge variant={status?.enabled ? "default" : "secondary"}>
              {status?.enabled ? "Enabled" : "Disabled"}
            </Badge>
          </div>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          {error && (
            <Alert variant="destructive">
              <CircleAlert />
              <AlertTitle>MFA unavailable</AlertTitle>
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}
          <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
            <p className="text-muted-foreground">
              {status?.enabled
                ? `${status.recovery_codes_remaining} recovery codes remaining.`
                : "Add a second step to your sign-in flow."}
            </p>
            {status?.enabled ? (
              <div className="flex flex-wrap gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setError(null);
                    setPassword("");
                    setActionDialog("regenerate");
                  }}
                >
                  <RefreshIcon />
                  Regenerate codes
                </Button>
                <Button
                  type="button"
                  variant="destructive"
                  size="sm"
                  onClick={() => {
                    setError(null);
                    setPassword("");
                    setActionCode("");
                    setActionDialog("disable");
                  }}
                >
                  <ShieldOff data-icon="inline-start" />
                  Disable
                </Button>
              </div>
            ) : (
              <Button
                type="button"
                size="sm"
                onClick={() => {
                  setError(null);
                  setSetupOpen(true);
                }}
              >
                <KeyRound data-icon="inline-start" />
                Enable MFA
              </Button>
            )}
          </div>
          {isLoading && !status && <Spinner className="text-muted-foreground size-4" />}
        </CardContent>
      </Card>

      <Dialog open={setupOpen} onOpenChange={(open) => (open ? setSetupOpen(true) : closeSetup())}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Set up two-factor authentication</DialogTitle>
            <DialogDescription>
              {setupStep === "password" && "Confirm your password to start setup."}
              {setupStep === "verify" && "Scan the QR code and enter the 6-digit code from your authenticator app."}
              {setupStep === "codes" && "Store these recovery codes somewhere safe."}
            </DialogDescription>
          </DialogHeader>

          {error && (
            <Alert variant="destructive">
              <CircleAlert />
              <AlertTitle>Unable to continue</AlertTitle>
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          {setupStep === "password" && (
            <div className="flex flex-col gap-4">
              <FieldGroup>
                <Field>
                  <FieldLabel htmlFor="mfa-password">Current password</FieldLabel>
                  <Input
                    id="mfa-password"
                    type="password"
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    autoComplete="current-password"
                  />
                </Field>
              </FieldGroup>
              <DialogFooter>
                <Button type="button" onClick={() => void startSetup()} disabled={!password || isBusy}>
                  {isBusy && <Spinner />}
                  Continue
                </Button>
              </DialogFooter>
            </div>
          )}

          {setupStep === "verify" && setup && (
            <div className="flex flex-col gap-4">
              <div className="flex justify-center rounded-lg border bg-white p-4">
                <QRCodeSVG value={setup.otpauth_url} size={192} />
              </div>
              <div className="flex flex-col gap-1">
                <p className="text-muted-foreground text-xs">Or enter this secret manually:</p>
                <code className="bg-muted rounded-md p-2 font-mono text-xs break-all">{setup.secret}</code>
              </div>
              <FieldGroup>
                <Field>
                  <FieldLabel htmlFor="mfa-setup-code">Authenticator code</FieldLabel>
                  <InputOTP
                    id="mfa-setup-code"
                    maxLength={6}
                    value={code}
                    onChange={setCode}
                    pattern="[0-9]*"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                  >
                    <InputOTPGroup>
                      {[0, 1, 2, 3, 4, 5].map((slot) => (
                        <InputOTPSlot key={slot} index={slot} />
                      ))}
                    </InputOTPGroup>
                  </InputOTP>
                </Field>
              </FieldGroup>
              <DialogFooter>
                <Button type="button" onClick={() => void confirmSetup()} disabled={code.length !== 6 || isBusy}>
                  {isBusy && <Spinner />}
                  Verify and enable
                </Button>
              </DialogFooter>
            </div>
          )}

          {setupStep === "codes" && <RecoveryCodeList codes={recoveryCodes} />}
          {setupStep === "codes" && (
            <DialogFooter>
              <Button type="button" onClick={closeSetup}>
                I saved my codes
              </Button>
            </DialogFooter>
          )}
        </DialogContent>
      </Dialog>

      <Dialog
        open={actionDialog !== null}
        onOpenChange={(open) => {
          if (!open) {
            setActionDialog(null);
            setError(null);
          }
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>
              {actionDialog === "disable" ? "Disable two-factor authentication" : "Regenerate recovery codes"}
            </DialogTitle>
            <DialogDescription>
              {actionDialog === "disable"
                ? "This will sign you out of all sessions. Confirm your password and current code."
                : "Confirm your password to replace all existing recovery codes."}
            </DialogDescription>
          </DialogHeader>
          {error && (
            <Alert variant="destructive">
              <CircleAlert />
              <AlertTitle>Unable to update MFA</AlertTitle>
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}
          <div className="flex flex-col gap-3">
            <FieldGroup>
              <Field>
                <FieldLabel htmlFor="mfa-action-password">Current password</FieldLabel>
                <Input
                  id="mfa-action-password"
                  type="password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  autoComplete="current-password"
                />
              </Field>
              {actionDialog === "disable" && (
                <Field>
                  <FieldLabel htmlFor="mfa-action-code">Authenticator or recovery code</FieldLabel>
                  <Input
                    id="mfa-action-code"
                    value={actionCode}
                    onChange={(event) => setActionCode(event.target.value)}
                    autoComplete="one-time-code"
                  />
                </Field>
              )}
            </FieldGroup>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setActionDialog(null)} disabled={isBusy}>
                Cancel
              </Button>
              <Button
                type="button"
                variant={actionDialog === "disable" ? "destructive" : "default"}
                onClick={() => void confirmAction()}
                disabled={isBusy || !password || (actionDialog === "disable" && !actionCode)}
              >
                {isBusy && <Spinner />}
                {actionDialog === "disable" ? "Disable MFA" : "Regenerate codes"}
              </Button>
            </DialogFooter>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}

function RefreshIcon() {
  return <ShieldCheck className="size-3.5" />;
}
