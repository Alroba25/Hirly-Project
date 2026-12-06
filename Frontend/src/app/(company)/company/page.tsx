import type { Metadata } from "next";
import { CompanyDashboard } from "@/features/company/components/company-dashboard";

export const metadata: Metadata = {
  title: "Company Dashboard",
  description: "Hirely company hiring overview, analytics, jobs, and recent candidates.",
};

export default function CompanyWorkspacePage() {
  return <CompanyDashboard />;
}
