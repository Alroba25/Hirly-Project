import type { Metadata } from "next";
import { CandidateApplicationDetailsView } from "@/features/applications/components/candidate-application-details-view";

export const metadata: Metadata = {
  title: "Application Details",
  description: "Review your application status timeline and submitted profile snapshot.",
};

export default async function CandidateApplicationDetailsPage({
  params,
}: {
  params: Promise<{ applicationId: string }>;
}) {
  const { applicationId } = await params;
  return <CandidateApplicationDetailsView applicationId={applicationId} />;
}
