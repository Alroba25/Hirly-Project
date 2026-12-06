import type { Metadata } from "next";
import { NotificationsPanel } from "@/features/notifications/components/notifications-panel";

export const metadata: Metadata = {
  title: "Notifications",
  description: "Stay updated on your Hirely job applications and interview activity.",
};

export default function CandidateNotificationsPage() {
  return <NotificationsPanel />;
}
