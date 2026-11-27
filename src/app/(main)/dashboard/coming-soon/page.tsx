import { Construction } from "lucide-react";
import type { Metadata } from "next";

import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { APP_CONFIG } from "@/config/app-config";

export const metadata: Metadata = {
  title: `Coming soon | ${APP_CONFIG.name}`,
  description: "Kanban and task management are coming soon.",
  robots: {
    index: false,
    follow: false,
  },
};

export default function Page() {
  return (
    <Empty className="min-h-[60vh]">
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <Construction />
        </EmptyMedia>
        <EmptyTitle>Coming soon</EmptyTitle>
        <EmptyDescription>
          Kanban and task management are being prepared. The API and pages will be added in the next step.
        </EmptyDescription>
      </EmptyHeader>
    </Empty>
  );
}
