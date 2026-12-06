import type { Metadata } from "next";

import { APP_CONFIG } from "@/config/app-config";
import { getCapEndpoint } from "@/config/cap-config";

import { LoginForm } from "./_components/login-form";
import { LoginGate } from "./_components/login-gate";

export const metadata: Metadata = {
  title: `Sign in | ${APP_CONFIG.name}`,
  description: "Sign in to Ilham Work.",
  robots: {
    index: false,
    follow: false,
  },
  alternates: {
    canonical: "/login",
  },
};

export default function LoginPage() {
  const capEndpoint = getCapEndpoint();
  return (
    <LoginGate>
      <main className="bg-background grid min-h-dvh lg:grid-cols-2">
        <section className="bg-primary text-primary-foreground hidden flex-col justify-between p-10 lg:flex">
          <div className="flex items-center gap-2">
            <span className="flex size-8 items-center justify-center rounded-lg border border-current/20 text-sm font-semibold">
              IW
            </span>
            <span className="text-lg font-semibold tracking-tight">{APP_CONFIG.name}</span>
          </div>
          <div className="max-w-sm">
            <h1 className="text-3xl leading-tight font-medium text-balance">
              Manage files, users, and access in one place.
            </h1>
            <p className="text-primary-foreground/75 mt-3 text-sm leading-6">
              Sign in with your Ilham Work account to continue.
            </p>
          </div>
          <p className="text-primary-foreground/60 text-xs">{APP_CONFIG.copyright}</p>
        </section>

        <section className="flex items-center justify-center px-4 py-12 sm:px-8">
          <div className="w-full max-w-sm">
            <div className="mb-8 flex items-center gap-2 lg:hidden">
              <span className="bg-primary text-primary-foreground flex size-8 items-center justify-center rounded-lg text-sm font-semibold">
                IW
              </span>
              <span className="text-lg font-semibold tracking-tight">{APP_CONFIG.name}</span>
            </div>
            <div className="flex flex-col gap-2">
              <h1 className="text-2xl font-semibold tracking-tight">Sign in</h1>
              <p className="text-muted-foreground text-sm">Enter your username or email and password.</p>
            </div>
            <div className="mt-6">
              <LoginForm capEndpoint={capEndpoint} />
            </div>
          </div>
        </section>
      </main>
    </LoginGate>
  );
}
