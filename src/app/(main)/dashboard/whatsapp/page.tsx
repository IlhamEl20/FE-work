import type { Metadata } from "next";

import { APP_CONFIG } from "@/config/app-config";

import { WhatsAppInbox } from "./_components/whatsapp-inbox";

export const metadata: Metadata = {
  title: `WhatsApp | ${APP_CONFIG.name}`,
  description: "Read and reply to WhatsApp conversations.",
  alternates: {
    canonical: "/dashboard/whatsapp",
  },
};

export default function Page() {
  return <WhatsAppInbox />;
}
