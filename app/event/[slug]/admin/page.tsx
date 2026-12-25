import type { Metadata } from "next";
import { HostDashboard } from "@/components/host-dashboard";

export const metadata: Metadata = { title: "Host dashboard" };

export default function EventAdminPage({ params }: { params: { slug: string } }) {
  return <HostDashboard slug={params.slug} />;
}
