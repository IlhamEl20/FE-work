"use client";

import { createContext, type ReactNode, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";

import {
  ApiError,
  AUTH_UNAUTHORIZED_EVENT,
  type AuthUser,
  getAccessToken,
  getCurrentUser,
  type LoginOutcome,
  login as loginRequest,
  logout as logoutRequest,
  refreshSession,
} from "@/lib/api/client";

type AuthStatus = "loading" | "authenticated" | "unauthenticated" | "error";

interface AuthContextValue {
  status: AuthStatus;
  user: AuthUser | null;
  error: string | null;
  login: (identifier: string, password: string, capToken: string) => Promise<LoginOutcome>;
  logout: () => Promise<void>;
  retry: () => void;
  hasPermission: (permission: string) => boolean;
  hasAnyPermission: (permissions?: readonly string[]) => boolean;
  hasRole: (role: string) => boolean;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { readonly children: ReactNode }) {
  const [status, setStatus] = useState<AuthStatus>("loading");
  const [user, setUser] = useState<AuthUser | null>(null);
  const [error, setError] = useState<string | null>(null);
  const bootstrapAttempt = useRef(0);

  const bootstrap = useCallback(async () => {
    const attempt = ++bootstrapAttempt.current;
    setStatus("loading");
    setError(null);

    try {
      const nextUser = getAccessToken() ? await getCurrentUser() : await refreshSession();
      if (attempt !== bootstrapAttempt.current) {
        return;
      }

      if (nextUser) {
        setUser(nextUser);
        setStatus("authenticated");
        return;
      }

      setUser(null);
      setStatus("unauthenticated");
    } catch (cause) {
      if (attempt !== bootstrapAttempt.current) {
        return;
      }

      if (cause instanceof ApiError && cause.status === 401) {
        setUser(null);
        setStatus("unauthenticated");
        return;
      }

      setUser(null);
      setError(cause instanceof ApiError ? cause.message : "Unable to load your session.");
      setStatus("error");
    }
  }, []);

  useEffect(() => {
    void bootstrap();
  }, [bootstrap]);

  useEffect(() => {
    const handleUnauthorized = () => {
      setUser(null);
      setError(null);
      setStatus("unauthenticated");
    };

    window.addEventListener(AUTH_UNAUTHORIZED_EVENT, handleUnauthorized);
    return () => window.removeEventListener(AUTH_UNAUTHORIZED_EVENT, handleUnauthorized);
  }, []);

  const login = useCallback(async (identifier: string, password: string, capToken: string) => {
    const outcome = await loginRequest(identifier, password, capToken);
    if (outcome.status === "authenticated") {
      setUser(outcome.user);
      setError(null);
      setStatus("authenticated");
    }
    return outcome;
  }, []);

  const logout = useCallback(async () => {
    try {
      await logoutRequest();
    } catch {
      // Local session is cleared even when the API is unreachable.
    } finally {
      setUser(null);
      setError(null);
      setStatus("unauthenticated");
    }
  }, []);

  const retry = useCallback(() => {
    void bootstrap();
  }, [bootstrap]);

  const hasPermission = useCallback(
    (permission: string) => {
      if (!user) {
        return false;
      }
      if (user.roles.includes("superadmin")) {
        return true;
      }
      return user.permissions.includes(permission);
    },
    [user],
  );

  const hasAnyPermission = useCallback(
    (permissions?: readonly string[]) => {
      if (!permissions || permissions.length === 0) {
        return true;
      }
      if (!user) {
        return false;
      }
      if (user.roles.includes("superadmin")) {
        return true;
      }
      return permissions.some((permission) => user.permissions.includes(permission));
    },
    [user],
  );

  const hasRole = useCallback((role: string) => user?.roles.includes(role) ?? false, [user]);

  const value = useMemo<AuthContextValue>(
    () => ({
      status,
      user,
      error,
      login,
      logout,
      retry,
      hasPermission,
      hasAnyPermission,
      hasRole,
    }),
    [status, user, error, login, logout, retry, hasPermission, hasAnyPermission, hasRole],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within AuthProvider");
  }
  return context;
}
