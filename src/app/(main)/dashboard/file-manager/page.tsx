import type { Metadata } from "next";

import { APP_CONFIG } from "@/config/app-config";

import type { FileManagerView } from "./_components/data";
import { FileManager } from "./_components/file-manager";

export const metadata: Metadata = {
  title: `File Manager | ${APP_CONFIG.name}`,
  description: "Browse, upload, share, and organize files and folders.",
  alternates: {
    canonical: "/dashboard/file-manager",
  },
};

interface PageProps {
  searchParams: Promise<{ view?: string | string[] }>;
}

export default async function Page({ searchParams }: PageProps) {
  const { view } = await searchParams;
  const activeView: FileManagerView = view === "list" ? "list" : "grid";

  return <FileManager initialView={activeView} />;
}
