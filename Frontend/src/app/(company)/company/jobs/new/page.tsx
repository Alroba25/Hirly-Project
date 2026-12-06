import type { Metadata } from "next";
import { CompanyJobCreateView } from "@/features/company/components/company-job-create-view";

export const metadata: Metadata = {
  title: "Create Job",
  description: "Create a new job draft in your Hirely company workspace.",
};

export default function CompanyCreateJobPage() {
  return <CompanyJobCreateView />;
}
