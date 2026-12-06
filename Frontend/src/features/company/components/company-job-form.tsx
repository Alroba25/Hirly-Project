"use client";

import { useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { AlertCircle } from "lucide-react";
import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Input,
} from "@/components/ui";
import { ApiError } from "@/lib/api-error";
import { SkillsInput } from "@/features/candidate/components/skills-input";
import { EXPERIENCE_RANGE_OPTIONS } from "@/features/candidate/types/candidate-profile.types";
import {
  companyJobSchema,
  parseMultilineList,
  type CompanyJobFormValues,
} from "@/features/company/schemas/company.schemas";
import type {
  CompanyJob,
  CreateCompanyJobPayload,
} from "@/features/company/types/company.types";
import {
  EMPLOYMENT_TYPES,
  EMPLOYMENT_TYPE_LABELS,
  WORK_MODES,
  WORK_MODE_LABELS,
} from "@/features/jobs/types/job.types";
import { cn } from "@/utils/cn";

export interface CompanyJobFormProps {
  initialJob?: CompanyJob;
  submitLabel: string;
  onCancel?: () => void;
  onSubmitPayload: (payload: CreateCompanyJobPayload) => Promise<void>;
}

function toDateInputValue(iso?: string | null): string {
  if (!iso) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return date.toISOString().slice(0, 10);
}

function getDefaultValues(job?: CompanyJob): CompanyJobFormValues {
  return {
    title: job?.title ?? "",
    department: job?.department ?? "",
    employmentType: job?.employmentType ?? "full-time",
    workMode: job?.workMode ?? "hybrid",
    experienceRange: job?.experienceRange ?? "",
    city: job?.location?.city ?? "",
    country: job?.location?.country ?? "",
    description: job?.description ?? "",
    responsibilitiesText: job?.responsibilities?.join("\n") ?? "",
    requirementsText: job?.requirements?.join("\n") ?? "",
    skills: job?.skills ?? [],
    includeSalary: Boolean(job?.salary),
    salaryMin: job?.salary ? String(job.salary.min) : "",
    salaryMax: job?.salary ? String(job.salary.max) : "",
    salaryCurrency: job?.salary?.currency ?? "USD",
    salaryVisible: job?.salary ? job.salary.isVisible : true,
    applicationDeadline: toDateInputValue(job?.applicationDeadline),
  };
}

export function CompanyJobForm({
  initialJob,
  submitLabel,
  onCancel,
  onSubmitPayload,
}: CompanyJobFormProps) {
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    control,
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<CompanyJobFormValues>({
    resolver: zodResolver(companyJobSchema),
    defaultValues: getDefaultValues(initialJob),
  });

  const includeSalary = useWatch({ control, name: "includeSalary" });

  const onSubmit = async (values: CompanyJobFormValues) => {
    setServerError(null);

    const payload: CreateCompanyJobPayload = {
      title: values.title.trim(),
      department: values.department.trim(),
      employmentType: values.employmentType,
      workMode: values.workMode,
      experienceRange: values.experienceRange || null,
      location:
        values.city.trim() && values.country.trim()
          ? { city: values.city.trim(), country: values.country.trim() }
          : null,
      description: values.description.trim() ? values.description.trim() : null,
      responsibilities: parseMultilineList(values.responsibilitiesText),
      requirements: parseMultilineList(values.requirementsText),
      skills: values.skills,
      salary: values.includeSalary
        ? {
            min: Number(values.salaryMin),
            max: Number(values.salaryMax),
            currency: values.salaryCurrency.trim().toUpperCase(),
            isVisible: values.salaryVisible,
          }
        : null,
      applicationDeadline: values.applicationDeadline
        ? new Date(`${values.applicationDeadline}T23:59:59.000Z`).toISOString()
        : null,
    };

    try {
      await onSubmitPayload(payload);
    } catch (error) {
      setServerError(
        error instanceof ApiError ? error.message : "Unable to save this job position.",
      );
    }
  };

  const selectClass =
    "h-11 w-full rounded-xl border border-line bg-surface px-3.5 text-sm text-ink transition-colors hover:border-line-strong focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/25 focus-visible:border-brand disabled:bg-surface-subtle";

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6" noValidate>
      {serverError ? (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-2xl border border-red-200 bg-danger-soft px-4 py-3.5 text-sm text-red-700"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-danger" />
          <span>{serverError}</span>
        </div>
      ) : null}

      {/* Basics */}
      <Card padding="lg">
        <CardHeader>
          <CardTitle>Role Basics</CardTitle>
          <CardDescription>
            Required fields to create a draft. Description, experience level, skills, and location
            (for non-remote roles) are required before publishing.
          </CardDescription>
        </CardHeader>

        <CardContent className="grid gap-4 sm:grid-cols-2">
          <Input
            label="Job title *"
            placeholder="Senior Frontend Engineer"
            disabled={isSubmitting}
            error={errors.title?.message}
            {...register("title")}
          />

          <Input
            label="Department *"
            placeholder="Engineering"
            disabled={isSubmitting}
            error={errors.department?.message}
            {...register("department")}
          />

          <div className="space-y-1.5">
            <label htmlFor="job-employment-type" className="block text-sm font-medium text-ink">
              Employment type *
            </label>
            <select
              id="job-employment-type"
              disabled={isSubmitting}
              className={selectClass}
              {...register("employmentType")}
            >
              {EMPLOYMENT_TYPES.map((type) => (
                <option key={type} value={type}>
                  {EMPLOYMENT_TYPE_LABELS[type]}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="job-work-mode" className="block text-sm font-medium text-ink">
              Work mode *
            </label>
            <select
              id="job-work-mode"
              disabled={isSubmitting}
              className={selectClass}
              {...register("workMode")}
            >
              {WORK_MODES.map((mode) => (
                <option key={mode} value={mode}>
                  {WORK_MODE_LABELS[mode]}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="job-experience" className="block text-sm font-medium text-ink">
              Experience range
            </label>
            <select
              id="job-experience"
              disabled={isSubmitting}
              className={selectClass}
              {...register("experienceRange")}
            >
              <option value="">Not specified</option>
              {EXPERIENCE_RANGE_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <Input
            label="Application deadline"
            type="date"
            disabled={isSubmitting}
            error={errors.applicationDeadline?.message}
            {...register("applicationDeadline")}
          />

          <Input
            label="City"
            placeholder="Cairo"
            disabled={isSubmitting}
            error={errors.city?.message}
            {...register("city")}
          />

          <Input
            label="Country"
            placeholder="Egypt"
            disabled={isSubmitting}
            error={errors.country?.message}
            {...register("country")}
          />
        </CardContent>
      </Card>

      {/* Description, Responsibilities, Requirements & Skills */}
      <Card padding="lg">
        <CardHeader>
          <CardTitle>Role Description &amp; Requirements</CardTitle>
          <CardDescription>
            Hirely uses these details together with candidate CVs when generating interview
            questions.
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-5">
          <div className="space-y-1.5">
            <label htmlFor="job-description" className="block text-sm font-medium text-ink">
              Job description
            </label>
            <textarea
              id="job-description"
              rows={5}
              disabled={isSubmitting}
              placeholder="Outline the mission of the role, team context, and impact..."
              className={cn(
                "w-full rounded-xl border bg-surface px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-muted/80 resize-y",
                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/25 focus-visible:border-brand",
                errors.description ? "border-danger" : "border-line hover:border-line-strong",
              )}
              {...register("description")}
            />
            {errors.description?.message ? (
              <p role="alert" className="text-xs font-medium text-danger">
                {errors.description.message}
              </p>
            ) : null}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label htmlFor="job-responsibilities" className="block text-sm font-medium text-ink">
                Responsibilities <span className="text-xs font-normal text-ink-muted">(one per line)</span>
              </label>
              <textarea
                id="job-responsibilities"
                rows={4}
                disabled={isSubmitting}
                placeholder={"Architect scalable React components\nCollaborate with backend engineers"}
                className="w-full rounded-xl border border-line bg-surface px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-muted/80 hover:border-line-strong focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/25 focus-visible:border-brand resize-y"
                {...register("responsibilitiesText")}
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="job-requirements" className="block text-sm font-medium text-ink">
                Requirements <span className="text-xs font-normal text-ink-muted">(one per line)</span>
              </label>
              <textarea
                id="job-requirements"
                rows={4}
                disabled={isSubmitting}
                placeholder={"3+ years with TypeScript & Next.js\nStrong REST API integration experience"}
                className="w-full rounded-xl border border-line bg-surface px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-muted/80 hover:border-line-strong focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/25 focus-visible:border-brand resize-y"
                {...register("requirementsText")}
              />
            </div>
          </div>

          <Controller
            control={control}
            name="skills"
            render={({ field }) => (
              <SkillsInput
                value={field.value}
                onChange={field.onChange}
                disabled={isSubmitting}
                maxSkills={30}
                error={errors.skills?.message}
              />
            )}
          />
        </CardContent>
      </Card>

      {/* Compensation */}
      <Card padding="lg">
        <CardHeader>
          <div className="flex items-center justify-between gap-3">
            <div>
              <CardTitle>Compensation (Optional)</CardTitle>
              <CardDescription>
                Include a salary range and control whether candidates see it publicly.
              </CardDescription>
            </div>
            <label className="inline-flex items-center gap-2 text-xs font-semibold text-ink cursor-pointer">
              <input
                type="checkbox"
                className="h-4 w-4 rounded border-line-strong text-brand focus:ring-brand"
                disabled={isSubmitting}
                {...register("includeSalary")}
              />
              Include salary
            </label>
          </div>
        </CardHeader>

        {includeSalary ? (
          <CardContent className="grid gap-4 sm:grid-cols-3">
            <Input
              label="Minimum"
              type="number"
              min={0}
              placeholder="60000"
              disabled={isSubmitting}
              error={errors.salaryMin?.message}
              {...register("salaryMin")}
            />
            <Input
              label="Maximum"
              type="number"
              min={0}
              placeholder="90000"
              disabled={isSubmitting}
              error={errors.salaryMax?.message}
              {...register("salaryMax")}
            />
            <Input
              label="Currency (ISO 3-letter)"
              placeholder="USD"
              maxLength={3}
              disabled={isSubmitting}
              error={errors.salaryCurrency?.message}
              {...register("salaryCurrency")}
            />
            <label className="inline-flex items-center gap-2 text-xs font-medium text-ink-secondary sm:col-span-3 cursor-pointer">
              <input
                type="checkbox"
                className="h-4 w-4 rounded border-line-strong text-brand focus:ring-brand"
                disabled={isSubmitting}
                {...register("salaryVisible")}
              />
              Show salary range publicly on job listing
            </label>
          </CardContent>
        ) : null}
      </Card>

      {/* Actions */}
      <div className="flex flex-wrap items-center justify-end gap-3 rounded-2xl border border-line bg-surface p-5 shadow-[var(--shadow-card)]">
        {onCancel ? (
          <Button variant="outline" onClick={onCancel} disabled={isSubmitting}>
            Cancel
          </Button>
        ) : null}
        <Button type="submit" size="lg" isLoading={isSubmitting} disabled={isSubmitting}>
          {isSubmitting ? "Saving..." : submitLabel}
        </Button>
      </div>
    </form>
  );
}
