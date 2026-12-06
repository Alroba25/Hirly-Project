import type { Metadata } from "next";
import { CompanyApplicantDetailsView } from "@/features/company/components/company-applicant-details-view";

export const metadata: Metadata = {
  title: "Applicant Review",
  description: "Review candidate profile, CV, micro-interview video, and AI screening results.",
};

export default async function CompanyApplicantDetailsPage({
  params,
}: {
  params: Promise<{ applicationId: string }>;
}) {
  const { applicationId } = await params;
  return <CompanyApplicantDetailsView applicationId={applicationId} />;
}
