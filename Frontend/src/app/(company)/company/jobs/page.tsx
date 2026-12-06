import type { Metadata } from "next";
import { CompanyJobsListView } from "@/features/company/components/company-jobs-list-view";

export const metadata: Metadata = {
  title: "Company Jobs",
  description: "Manage your company job drafts, published roles, and closed positions.",
};

export default function CompanyJobsPage() {
  return <CompanyJobsListView />;
}
