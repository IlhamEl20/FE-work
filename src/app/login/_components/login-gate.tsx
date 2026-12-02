"use client";

import { type ReactNode, useEffect, useState } from "react";

import { useRouter } from "next/navigation";

import { Spinner } from "@/components/ui/spinner";
import { DASHBOARD_PATH } from "@/config/api-config";
import { getAccessToken, getCurrentUser, refreshSession } from "@/lib/api/client";

interface LoginGateProps {
  children: ReactNode;
}

export function LoginGate({ children }: LoginGateProps) {
  const router = useRouter();
  const [isChecking, setIsChecking] = useState(true);

  useEffect(() => {
    let cancelled = false;

    const checkSession = async () => {
      try {
        const user = getAccessToken() ? await getCurrentUser() : await refreshSession();
        if (!cancelled && user) {
          router.replace(DASHBOARD_PATH);
          return;
        }
      } catch {
        // A failed check falls through to the login form.
      }

      if (!cancelled) {
        setIsChecking(false);
      }
    };

    void checkSession();
    return () => {
      cancelled = true;
    };
  }, [router]);

  if (isChecking) {
    return (
      <main className="bg-background flex min-h-dvh items-center justify-center px-6">
        <div className="flex flex-col items-center gap-3 text-center">
          <Spinner className="text-muted-foreground size-6" />
          <p className="text-muted-foreground text-sm">Checking your session...</p>
        </div>
      </main>
    );
  }

  return <>{children}</>;
}
