"use client";

import { useState } from "react";

import { useRouter } from "next/navigation";

import { zodResolver } from "@hookform/resolvers/zod";
import { CircleAlert } from "lucide-react";
import { Controller, useForm } from "react-hook-form";
import { z } from "zod";

import { CapWidget } from "@/components/cap-widget";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { DASHBOARD_PATH } from "@/config/api-config";
import { ApiError, login } from "@/lib/api/client";

import { MFAForm } from "./mfa-form";

const formSchema = z.object({
  identifier: z.string().trim().min(1, { message: "Enter your username or email." }),
  password: z.string().min(1, { message: "Enter your password." }),
});

type LoginValues = z.infer<typeof formSchema>;

interface LoginFormProps {
  capEndpoint: string | null;
}

export function LoginForm({ capEndpoint }: LoginFormProps) {
  const router = useRouter();
  const [serverError, setServerError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [mfaChallenge, setMfaChallenge] = useState<{ token: string; expiresIn: number } | null>(null);
  const [capToken, setCapToken] = useState<string | null>(null);
  const [capResetKey, setCapResetKey] = useState(0);

  const form = useForm<LoginValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      identifier: "",
      password: "",
    },
  });

  const resetCaptcha = () => {
    setCapToken(null);
    setCapResetKey((value) => value + 1);
  };

  const onSubmit = async (values: LoginValues) => {
    setServerError(null);
    if (!capEndpoint) {
      setServerError("CAPTCHA belum dikonfigurasi. Hubungi administrator.");
      return;
    }
    if (!capToken) {
      setServerError("Selesaikan CAPTCHA sebelum masuk.");
      return;
    }
    setIsSubmitting(true);

    try {
      const outcome = await login(values.identifier, values.password, capToken);
      if (outcome.status === "mfa_required") {
        setMfaChallenge({ token: outcome.challengeToken, expiresIn: outcome.expiresIn });
        return;
      }
      router.replace(DASHBOARD_PATH);
    } catch (cause) {
      setServerError(cause instanceof ApiError ? cause.message : "Unable to sign in. Try again.");
      resetCaptcha();
    } finally {
      setIsSubmitting(false);
    }
  };

  if (mfaChallenge) {
    return (
      <MFAForm
        challengeToken={mfaChallenge.token}
        expiresIn={mfaChallenge.expiresIn}
        onBack={() => {
          setMfaChallenge(null);
          resetCaptcha();
        }}
      />
    );
  }

  return (
    <form noValidate onSubmit={form.handleSubmit(onSubmit)} className="flex flex-col gap-4">
      {serverError && (
        <Alert variant="destructive">
          <CircleAlert />
          <AlertTitle>Sign in failed</AlertTitle>
          <AlertDescription>{serverError}</AlertDescription>
        </Alert>
      )}
      <FieldGroup className="gap-4">
        <Controller
          control={form.control}
          name="identifier"
          render={({ field, fieldState }) => (
            <Field className="gap-1.5" data-invalid={fieldState.invalid}>
              <FieldLabel htmlFor="login-identifier">Username or email</FieldLabel>
              <Input
                {...field}
                id="login-identifier"
                type="text"
                placeholder="superadmin or you@example.com"
                autoComplete="username"
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                aria-invalid={fieldState.invalid}
              />
              {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
            </Field>
          )}
        />
        <Controller
          control={form.control}
          name="password"
          render={({ field, fieldState }) => (
            <Field className="gap-1.5" data-invalid={fieldState.invalid}>
              <FieldLabel htmlFor="login-password">Password</FieldLabel>
              <Input
                {...field}
                id="login-password"
                type="password"
                placeholder="Enter your password"
                autoComplete="current-password"
                aria-invalid={fieldState.invalid}
              />
              {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
            </Field>
          )}
        />
      </FieldGroup>
      {capEndpoint ? (
        <CapWidget key={capResetKey} endpoint={capEndpoint} onToken={setCapToken} />
      ) : (
        <Alert variant="destructive">
          <CircleAlert />
          <AlertTitle>CAPTCHA belum dikonfigurasi</AlertTitle>
          <AlertDescription>Set CAP_URL dan CAP_SITE_KEY pada build frontend.</AlertDescription>
        </Alert>
      )}
      <Button className="w-full" type="submit" disabled={isSubmitting || !capEndpoint || !capToken}>
        {isSubmitting && <Spinner />}
        {isSubmitting ? "Signing in..." : "Sign in"}
      </Button>
    </form>
  );
}
