"use client";

import { type FormEvent, useState } from "react";

import { useRouter } from "next/navigation";

import { ArrowLeft, CircleAlert, KeyRound } from "lucide-react";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp";
import { Spinner } from "@/components/ui/spinner";
import { DASHBOARD_PATH } from "@/config/api-config";
import { ApiError, completeMFA } from "@/lib/api/client";

interface MFAFormProps {
  challengeToken: string;
  expiresIn: number;
  onBack: () => void;
}

export function MFAForm({ challengeToken, expiresIn, onBack }: MFAFormProps) {
  const router = useRouter();
  const [code, setCode] = useState("");
  const [useRecovery, setUseRecovery] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!code.trim() || isSubmitting) {
      return;
    }
    setError(null);
    setIsSubmitting(true);
    try {
      await completeMFA(challengeToken, code.trim());
      router.replace(DASHBOARD_PATH);
    } catch (cause) {
      setError(cause instanceof ApiError ? cause.message : "Unable to verify the code. Try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <div className="bg-muted/30 flex items-start gap-3 rounded-lg border p-3">
        <KeyRound className="text-muted-foreground mt-0.5 size-4" />
        <div className="flex flex-col gap-1">
          <p className="text-sm font-medium">Two-factor verification</p>
          <p className="text-muted-foreground text-xs">
            Enter the 6-digit code from your authenticator app. This challenge expires in about{" "}
            {Math.max(1, Math.ceil(expiresIn / 60))} minutes.
          </p>
        </div>
      </div>

      {error && (
        <Alert variant="destructive">
          <CircleAlert />
          <AlertTitle>Verification failed</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      <FieldGroup>
        <Field>
          <FieldLabel htmlFor="mfa-code">{useRecovery ? "Recovery code" : "Authenticator code"}</FieldLabel>
          {useRecovery ? (
            <Input
              id="mfa-code"
              value={code}
              onChange={(event) => setCode(event.target.value)}
              placeholder="XXXX-XXXX-XXXX-XXXX"
              autoComplete="one-time-code"
              autoCapitalize="characters"
              spellCheck={false}
            />
          ) : (
            <InputOTP
              id="mfa-code"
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
          )}
        </Field>
      </FieldGroup>

      <Button className="w-full" type="submit" disabled={isSubmitting || !code.trim()}>
        {isSubmitting && <Spinner />}
        {isSubmitting ? "Verifying..." : "Verify and sign in"}
      </Button>
      <div className="flex items-center justify-between gap-2">
        <Button type="button" variant="ghost" size="sm" onClick={onBack} disabled={isSubmitting}>
          <ArrowLeft data-icon="inline-start" />
          Back to sign in
        </Button>
        <Button
          type="button"
          variant="link"
          size="sm"
          onClick={() => {
            setUseRecovery((current) => !current);
            setCode("");
          }}
          disabled={isSubmitting}
        >
          {useRecovery ? "Use authenticator code" : "Use recovery code"}
        </Button>
      </div>
    </form>
  );
}
