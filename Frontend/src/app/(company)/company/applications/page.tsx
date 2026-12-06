import { Suspense } from "react";
import type { Metadata } from "next";
import { LoadingState } from "@/components/ui";
import { CompanyApplicationsListView } from "@/features/company/components/company-applications-list-view";

export const metadata: Metadata = {
  title: "Applicants",
  description: "Review and filter all candidate applications across your Hirely jobs.",
};

export default function CompanyApplicationsPage() {
  return (
    <Suspense
      fallback={
        <LoadingState
          title="Loading applicants..."
          description="Preparing your company applicants console."
        />
      }
    >
      <CompanyApplicationsListView />
    </Suspense>
  );
}
