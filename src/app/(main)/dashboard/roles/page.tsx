import type { Metadata } from "next";

import { APP_CONFIG } from "@/config/app-config";

import { Roles } from "./_components/roles";

export const metadata: Metadata = {
  title: `Roles & Permissions | ${APP_CONFIG.name}`,
  description: "Manage access roles and their effective permissions.",
  alternates: {
    canonical: "/dashboard/roles",
  },
};

export default function Page() {
  return <Roles />;
}
