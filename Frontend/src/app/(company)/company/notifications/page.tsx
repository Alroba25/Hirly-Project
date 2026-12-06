import type { Metadata } from "next";
import { NotificationsPanel } from "@/features/notifications/components/notifications-panel";

export const metadata: Metadata = {
  title: "Company Notifications",
  description: "Track new candidate applications, micro-interview submissions, and screening updates.",
};

export default function CompanyNotificationsPage() {
  return <NotificationsPanel />;
}
