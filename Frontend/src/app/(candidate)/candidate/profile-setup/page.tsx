import type { Metadata } from "next";
import { CandidateProfileSetupForm } from "@/features/candidate/components/candidate-profile-setup-form";

export const metadata: Metadata = {
  title: "Candidate Profile Setup",
  description: "Complete your Hirely candidate profile and upload your CV.",
};

export default function CandidateProfileSetupPage() {
  return <CandidateProfileSetupForm />;
}
