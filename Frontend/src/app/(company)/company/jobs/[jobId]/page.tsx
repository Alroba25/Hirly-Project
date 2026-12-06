import type { Metadata } from "next";
import { CompanyJobDetailsView } from "@/features/company/components/company-job-details-view";

export const metadata: Metadata = {
  title: "Manage Job",
  description: "Edit job details, publish or close the role, and generate AI interview questions.",
};

export default async function CompanyJobDetailsPage({
  params,
}: {
  params: Promise<{ jobId: string }>;
}) {
  const { jobId } = await params;
  return <CompanyJobDetailsView jobId={jobId} />;
}
