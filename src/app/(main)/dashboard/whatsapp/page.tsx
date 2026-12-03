import type { Metadata } from "next";

import { APP_CONFIG } from "@/config/app-config";

import { WhatsAppWorkspace } from "./_components/whatsapp-workspace";

export const metadata: Metadata = {
  title: `WhatsApp | ${APP_CONFIG.name}`,
  description: "Manage WhatsApp templates and broadcasts.",
  alternates: {
    canonical: "/dashboard/whatsapp",
  },
};

export default function Page() {
  return <WhatsAppWorkspace />;
}
