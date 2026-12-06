import type { Metadata } from "next";
import { JobDetailsView } from "@/features/jobs/components/job-details-view";

export const metadata: Metadata = {
  title: "Job Details",
  description: "Review job specifications, requirements, and company details on Hirely.",
};

export default async function CandidateJobDetailsPage({
  params,
}: {
  params: Promise<{ jobId: string }>;
}) {
  const { jobId } = await params;
  return <JobDetailsView jobId={jobId} />;
}
