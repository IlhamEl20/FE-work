import type { Metadata } from "next";

import { APP_CONFIG } from "@/config/app-config";

import { Users } from "./_components/users";

export const metadata: Metadata = {
  title: `Users | ${APP_CONFIG.name}`,
  description: "Manage user accounts, roles, and access.",
  alternates: {
    canonical: "/dashboard/users",
  },
};

export default function Page() {
  return <Users />;
}
