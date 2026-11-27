import type { Metadata } from "next";

import { APP_CONFIG } from "@/config/app-config";

import { Account } from "./_components/account";

export const metadata: Metadata = {
  title: `Profile | ${APP_CONFIG.name}`,
  description: "Your account information and effective permissions.",
  alternates: {
    canonical: "/dashboard/profile",
  },
};

export default function Page() {
  return <Account />;
}
