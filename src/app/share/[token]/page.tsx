import type { Metadata } from "next";

import { PublicShareView } from "./_components/public-share";

export const metadata: Metadata = {
  title: "Shared files | Studio Admin",
  description: "View and download shared files.",
  robots: {
    index: false,
    follow: false,
  },
};

interface PageProps {
  params: Promise<{ token: string }>;
}

export default async function Page({ params }: PageProps) {
  const { token } = await params;
  return <PublicShareView token={token} />;
}
