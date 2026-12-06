import type { Metadata } from "next";
import { CandidateApplicationsView } from "@/features/applications/components/candidate-applications-view";

export const metadata: Metadata = {
  title: "My Applications",
  description: "Track your submitted job applications and statuses on Hirely.",
};

export default function CandidateApplicationsPage() {
  return <CandidateApplicationsView />;
}
