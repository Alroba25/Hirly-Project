import type { Metadata } from "next";
import { CandidateDashboard } from "@/features/candidate/components/candidate-dashboard";

export const metadata: Metadata = {
  title: "Candidate Dashboard",
  description: "Your Hirely candidate overview, applications, and notifications.",
};

export default function CandidateWorkspacePage() {
  return <CandidateDashboard />;
}
