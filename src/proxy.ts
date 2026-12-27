import { type NextRequest, NextResponse } from "next/server";

import { SECURITY_HEADERS } from "../security-headers.mjs";

const REDIRECTS: Record<string, string> = {
  "/dashboard": "/dashboard/file-manager",
  "/dashboard/default": "/dashboard/file-manager",
  "/auth/v1/login": "/login",
  "/auth/v1/register": "/login",
  "/auth/v2/login": "/login",
  "/auth/v2/register": "/login",
};

export function proxy(request: NextRequest) {
  const destination = REDIRECTS[request.nextUrl.pathname];
  if (!destination) {
    return NextResponse.next();
  }
  const response = NextResponse.redirect(new URL(destination, request.url), 307);
  for (const header of SECURITY_HEADERS) {
    response.headers.set(header.key, header.value);
  }
  return response;
}

export const config = {
  matcher: [
    "/dashboard",
    "/dashboard/default",
    "/auth/v1/login",
    "/auth/v1/register",
    "/auth/v2/login",
    "/auth/v2/register",
  ],
};
