import type { Metadata } from "next";

import { APP_CONFIG } from "@/config/app-config";

import { ActivityLog } from "./_components/activity-log";

export const metadata: Metadata = {
  title: `Activity Log | ${APP_CONFIG.name}`,
  description: "Review security and administrative activity.",
  alternates: {
    canonical: "/dashboard/activity-log",
  },
};

export default function Page() {
  return <ActivityLog />;
}
