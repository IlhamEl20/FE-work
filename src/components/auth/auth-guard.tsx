"use client";

import { type ReactNode, useEffect, useMemo } from "react";

import { usePathname, useRouter } from "next/navigation";

import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { LOGIN_PATH, UNAUTHORIZED_PATH } from "@/config/api-config";
import { findRoutePermissions } from "@/navigation/sidebar/filter-sidebar-items";

import { useAuth } from "./auth-provider";

function RedirectState({ message }: { readonly message: string }) {
  return (
    <div className="bg-background flex min-h-dvh items-center justify-center px-6">
      <div className="flex flex-col items-center gap-3 text-center">
        <Spinner className="text-muted-foreground size-6" />
        <p className="text-muted-foreground text-sm">{message}</p>
      </div>
    </div>
  );
}

export function AuthGuard({ children }: { readonly children: ReactNode }) {
  const { status, error, retry, hasAnyPermission } = useAuth();
  const pathname = usePathname();
  const router = useRouter();

  const requiredPermissions = useMemo(() => findRoutePermissions(pathname), [pathname]);
  const allowed = !requiredPermissions || hasAnyPermission(requiredPermissions);

  useEffect(() => {
    if (status === "unauthenticated") {
      router.replace(LOGIN_PATH);
    }
  }, [status, router]);

  useEffect(() => {
    if (status === "authenticated" && !allowed) {
      router.replace(UNAUTHORIZED_PATH);
    }
  }, [status, allowed, router]);

  if (status === "loading") {
    return <RedirectState message="Checking your session..." />;
  }

  if (status === "error") {
    return (
      <div className="bg-background flex min-h-dvh items-center justify-center px-6">
        <div className="flex max-w-sm flex-col items-center gap-4 text-center">
          <h1 className="text-lg font-medium">We could not load your session</h1>
          <p className="text-muted-foreground text-sm">{error ?? "Check your connection and try again."}</p>
          <Button onClick={retry}>Try again</Button>
        </div>
      </div>
    );
  }

  if (status === "unauthenticated") {
    return <RedirectState message="Redirecting to sign in..." />;
  }

  if (!allowed) {
    return <RedirectState message="You do not have access to this page. Redirecting..." />;
  }

  return <>{children}</>;
}
