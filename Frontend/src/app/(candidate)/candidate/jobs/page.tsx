import type { Metadata } from "next";
import { JobsDiscoveryView } from "@/features/jobs/components/jobs-discovery-view";

export const metadata: Metadata = {
  title: "Browse Jobs",
  description: "Explore published job opportunities on Hirely.",
};

export default function CandidateJobsPage() {
  return <JobsDiscoveryView />;
}
