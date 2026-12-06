"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { ArrowLeft, Building2 } from "lucide-react";
import { EmptyState, LoadingState, buttonClasses } from "@/components/ui";
import { CompanyJobForm } from "@/features/company/components/company-job-form";
import { companyAnalyticsQueryKeys } from "@/features/company/services/company-analytics.service";
import {
  companyJobsQueryKeys,
  createCompanyJob,
} from "@/features/company/services/company-jobs.service";
import {
  companyProfileQueryKeys,
  fetchCompanyProfile,
} from "@/features/company/services/company-profile.service";
import type { CreateCompanyJobPayload } from "@/features/company/types/company.types";

export function CompanyJobCreateView() {
  const router = useRouter();
  const queryClient = useQueryClient();

  const profileQuery = useQuery({
    queryKey: companyProfileQueryKeys.detail(),
    queryFn: fetchCompanyProfile,
    staleTime: 60 * 1000,
  });

  if (profileQuery.isPending) {
    return (
      <LoadingState
        title="Checking company profile..."
        description="Preparing the job creation workspace."
      />
    );
  }

  if (!profileQuery.data) {
    return (
      <EmptyState
        icon={<Building2 className="h-5 w-5 text-brand" />}
        title="Create your company profile first"
        description="You need a company profile before creating job drafts or publishing roles."
        action={
          <Link
            href="/company/profile"
            className={buttonClasses({ variant: "primary", size: "md" })}
          >
            Set Up Company Profile
          </Link>
        }
      />
    );
  }

  const handleCreate = async (payload: CreateCompanyJobPayload) => {
    const created = await createCompanyJob(payload);
    void queryClient.invalidateQueries({ queryKey: companyJobsQueryKeys.all });
    void queryClient.invalidateQueries({ queryKey: companyAnalyticsQueryKeys.all });
    router.push(`/company/jobs/${created._id}`);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className="space-y-6"
    >
      <Link
        href="/company/jobs"
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-ink-secondary hover:text-ink"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Jobs
      </Link>

      <div className="rounded-2xl border border-line bg-surface p-6 shadow-[var(--shadow-card)]">
        <h1 className="font-display text-2xl font-bold tracking-tight text-ink">
          Create New Job Draft
        </h1>
        <p className="mt-1 text-sm text-ink-secondary">
          New jobs start as drafts. You can review and publish them immediately from the job
          management page.
        </p>
      </div>

      <CompanyJobForm
        submitLabel="Create Job Draft"
        onCancel={() => router.push("/company/jobs")}
        onSubmitPayload={handleCreate}
      />
    </motion.div>
  );
}
