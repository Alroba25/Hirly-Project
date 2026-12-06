"use client";

import { useEffect, useRef, useState, type ChangeEvent } from "react";
import Link from "next/link";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { motion } from "framer-motion";
import {
  AlertCircle,
  ArrowRight,
  Building2,
  CheckCircle2,
  Globe,
  Link2,
  Mail,
  MapPin,
  Phone,
  Trash2,
  UploadCloud,
} from "lucide-react";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  ErrorState,
  Input,
  LoadingState,
  buttonClasses,
} from "@/components/ui";
import { ApiError } from "@/lib/api-error";
import {
  companyProfileSchema,
  validateLogoFile,
  type CompanyProfileFormValues,
} from "@/features/company/schemas/company.schemas";
import { companyAnalyticsQueryKeys } from "@/features/company/services/company-analytics.service";
import {
  companyProfileQueryKeys,
  createCompanyProfile,
  deleteCompanyLogo,
  fetchCompanyProfile,
  updateCompanyProfile,
  uploadCompanyLogo,
} from "@/features/company/services/company-profile.service";
import { useCompanyLogoObjectUrl } from "@/features/company/hooks/use-company-logo-object-url";
import {
  COMPANY_SIZE_OPTIONS,
  LOGO_ALLOWED_EXTENSIONS,
  LOGO_MAX_SIZE_MB,
  type CompanyProfile,
  type CreateCompanyProfilePayload,
} from "@/features/company/types/company.types";
import { cn } from "@/utils/cn";

function toFormValues(profile: CompanyProfile): CompanyProfileFormValues {
  return {
    companyName: profile.companyName ?? "",
    industry: profile.industry ?? "",
    companySize: profile.companySize,
    city: profile.location?.city ?? "",
    country: profile.location?.country ?? "",
    description: profile.description ?? "",
    websiteUrl: profile.websiteUrl ?? "",
    linkedinUrl: profile.linkedinUrl ?? "",
    contactEmail: profile.contactEmail ?? "",
    contactPhone: profile.contactPhone ?? "",
  };
}

function toPayload(values: CompanyProfileFormValues): CreateCompanyProfilePayload {
  return {
    companyName: values.companyName.trim(),
    industry: values.industry.trim(),
    companySize: values.companySize,
    location: {
      city: values.city.trim(),
      country: values.country.trim(),
    },
    description: values.description.trim() ? values.description.trim() : null,
    websiteUrl: values.websiteUrl.trim() ? values.websiteUrl.trim() : null,
    linkedinUrl: values.linkedinUrl.trim() ? values.linkedinUrl.trim() : null,
    contactEmail: values.contactEmail.trim() ? values.contactEmail.trim().toLowerCase() : null,
    contactPhone: values.contactPhone.trim() ? values.contactPhone.trim() : null,
  };
}

export function CompanyProfileForm() {
  const queryClient = useQueryClient();
  const logoInputRef = useRef<HTMLInputElement>(null);
  const hydratedIdRef = useRef<string | null>(null);

  const [pendingLogoFile, setPendingLogoFile] = useState<File | null>(null);
  const [logoError, setLogoError] = useState<string | null>(null);
  const [isUploadingLogo, setIsUploadingLogo] = useState(false);
  const [isDeletingLogo, setIsDeletingLogo] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const profileQuery = useQuery({
    queryKey: companyProfileQueryKeys.detail(),
    queryFn: fetchCompanyProfile,
    staleTime: 60 * 1000,
  });

  const profile = profileQuery.data ?? null;
  const hasExistingProfile = Boolean(profile);
  const logoObjectUrl = useCompanyLogoObjectUrl(profile?.logo?.uploadedAt ?? null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<CompanyProfileFormValues>({
    resolver: zodResolver(companyProfileSchema),
    defaultValues: {
      companyName: "",
      industry: "",
      companySize: "11-50",
      city: "",
      country: "",
      description: "",
      websiteUrl: "",
      linkedinUrl: "",
      contactEmail: "",
      contactPhone: "",
    },
  });

  useEffect(() => {
    if (profile && hydratedIdRef.current !== profile._id) {
      hydratedIdRef.current = profile._id;
      reset(toFormValues(profile));
    }
  }, [profile, reset]);

  const isBusy = isSubmitting || isUploadingLogo || isDeletingLogo;

  const handleLogoInputChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file || isBusy) return;

    const validationError = validateLogoFile(file);
    if (validationError) {
      setLogoError(validationError);
      return;
    }

    setLogoError(null);
    setSuccessMessage(null);

    if (!hasExistingProfile) {
      setPendingLogoFile(file);
      return;
    }

    setIsUploadingLogo(true);
    try {
      const updated = await uploadCompanyLogo(file);
      queryClient.setQueryData(companyProfileQueryKeys.detail(), updated);
      setSuccessMessage("Company logo updated successfully.");
    } catch (error) {
      setLogoError(
        error instanceof ApiError ? error.message : "Unable to upload company logo.",
      );
    } finally {
      setIsUploadingLogo(false);
    }
  };

  const handleDeleteLogo = async () => {
    if (!profile?.logo || isBusy) return;
    setLogoError(null);
    setSuccessMessage(null);
    setIsDeletingLogo(true);

    try {
      const updated = await deleteCompanyLogo();
      queryClient.setQueryData(companyProfileQueryKeys.detail(), updated);
      setSuccessMessage("Company logo removed.");
    } catch (error) {
      setLogoError(
        error instanceof ApiError ? error.message : "Unable to remove company logo.",
      );
    } finally {
      setIsDeletingLogo(false);
    }
  };

  const onSubmit = async (values: CompanyProfileFormValues) => {
    setServerError(null);
    setLogoError(null);
    setSuccessMessage(null);

    const payload = toPayload(values);

    try {
      let saved = hasExistingProfile
        ? await updateCompanyProfile(payload)
        : await createCompanyProfile(payload);

      queryClient.setQueryData(companyProfileQueryKeys.detail(), saved);

      if (pendingLogoFile) {
        setIsUploadingLogo(true);
        try {
          saved = await uploadCompanyLogo(pendingLogoFile);
          queryClient.setQueryData(companyProfileQueryKeys.detail(), saved);
          setPendingLogoFile(null);
        } catch (err) {
          setLogoError(
            err instanceof ApiError
              ? err.message
              : "Profile saved, but logo upload failed. Please try again.",
          );
        } finally {
          setIsUploadingLogo(false);
        }
      }

      void queryClient.invalidateQueries({ queryKey: companyAnalyticsQueryKeys.all });
      setSuccessMessage(
        hasExistingProfile
          ? "Company profile updated successfully."
          : "Company profile created! You can now create and publish jobs.",
      );
    } catch (error) {
      setServerError(
        error instanceof ApiError ? error.message : "Unable to save company profile.",
      );
    }
  };

  if (profileQuery.isPending) {
    return (
      <LoadingState
        title="Loading company profile..."
        description="Fetching your saved company information."
      />
    );
  }

  if (profileQuery.isError) {
    return (
      <ErrorState
        title="Unable to load company profile"
        description={
          profileQuery.error instanceof ApiError
            ? profileQuery.error.message
            : "Please try again."
        }
        onRetry={() => void profileQuery.refetch()}
      />
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className="space-y-6"
    >
      {/* Header */}
      <div className="flex flex-col gap-4 rounded-2xl border border-line bg-surface p-6 shadow-[var(--shadow-card)] sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <Badge
              variant={profile?.isProfileComplete ? "accent" : "warning"}
              dot
            >
              {profile
                ? profile.isProfileComplete
                  ? "Profile Complete"
                  : "Add description to complete profile"
                : "Not Created Yet"}
            </Badge>
          </div>
          <h1 className="mt-2.5 font-display text-2xl font-bold tracking-tight text-ink">
            Company Profile
          </h1>
          <p className="mt-1 text-sm text-ink-secondary">
            This information appears on your published job postings to help candidates learn about
            your team.
          </p>
        </div>

        {hasExistingProfile ? (
          <Link
            href="/company/jobs/new"
            className={buttonClasses({ variant: "outline", size: "sm" })}
          >
            <span>Create a Job</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        ) : null}
      </div>

      {serverError ? (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-2xl border border-red-200 bg-danger-soft px-4 py-3.5 text-sm text-red-700"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-danger" />
          <span>{serverError}</span>
        </div>
      ) : null}

      {successMessage ? (
        <div
          role="status"
          className="flex items-start gap-2.5 rounded-2xl border border-accent-border bg-accent-soft px-4 py-3.5 text-sm text-ink"
        >
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
          <span>{successMessage}</span>
        </div>
      ) : null}

      {/* Logo Card */}
      <Card padding="lg">
        <CardHeader>
          <CardTitle>Company Logo</CardTitle>
          <CardDescription>
            PNG, JPEG, or WebP image up to {LOGO_MAX_SIZE_MB}MB.
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-3">
          <input
            ref={logoInputRef}
            type="file"
            accept={LOGO_ALLOWED_EXTENSIONS.join(",")}
            onChange={(e) => void handleLogoInputChange(e)}
            className="sr-only"
            aria-label="Upload company logo"
            disabled={isBusy}
          />

          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-4">
              <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-line bg-surface-subtle text-brand">
                {logoObjectUrl && profile ? (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img
                    src={logoObjectUrl}
                    alt={`${profile.companyName} logo`}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <Building2 className="h-7 w-7" />
                )}
              </div>

              <div className="text-xs text-ink-secondary">
                {pendingLogoFile ? (
                  <p className="font-semibold text-brand">
                    {pendingLogoFile.name} — ready to upload when you save your profile
                  </p>
                ) : profile?.logo ? (
                  <p className="font-semibold text-ink">{profile.logo.originalName}</p>
                ) : (
                  <p>No company logo uploaded yet.</p>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                isLoading={isUploadingLogo}
                disabled={isBusy}
                onClick={() => logoInputRef.current?.click()}
                leftIcon={<UploadCloud className="h-3.5 w-3.5" />}
              >
                {profile?.logo ? "Replace Logo" : "Upload Logo"}
              </Button>

              {profile?.logo ? (
                <Button
                  variant="ghost"
                  size="sm"
                  isLoading={isDeletingLogo}
                  disabled={isBusy}
                  onClick={() => void handleDeleteLogo()}
                  leftIcon={<Trash2 className="h-3.5 w-3.5 text-danger" />}
                  className="text-danger hover:bg-danger-soft hover:text-danger"
                >
                  Remove
                </Button>
              ) : null}
            </div>
          </div>

          {logoError ? (
            <p role="alert" className="text-xs font-medium text-danger">
              {logoError}
            </p>
          ) : null}
        </CardContent>
      </Card>

      {/* Main Profile Form */}
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6" noValidate>
        <Card padding="lg">
          <CardHeader>
            <CardTitle>Company Details</CardTitle>
            <CardDescription>
              Core organization details required before publishing jobs.
            </CardDescription>
          </CardHeader>

          <CardContent className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Company name *"
              placeholder="Acme Technologies"
              disabled={isBusy}
              leftAdornment={<Building2 className="h-4 w-4" />}
              error={errors.companyName?.message}
              {...register("companyName")}
            />

            <Input
              label="Industry *"
              placeholder="Software & AI"
              disabled={isBusy}
              error={errors.industry?.message}
              {...register("industry")}
            />

            <div className="w-full space-y-1.5">
              <label htmlFor="company-size" className="block text-sm font-medium text-ink">
                Company size *
              </label>
              <select
                id="company-size"
                disabled={isBusy}
                aria-invalid={Boolean(errors.companySize)}
                className={cn(
                  "h-11 w-full rounded-xl border bg-surface px-3.5 text-sm text-ink transition-colors",
                  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/25 focus-visible:border-brand",
                  errors.companySize ? "border-danger" : "border-line hover:border-line-strong",
                )}
                {...register("companySize")}
              >
                {COMPANY_SIZE_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
              {errors.companySize?.message ? (
                <p role="alert" className="text-xs font-medium text-danger">
                  {errors.companySize.message}
                </p>
              ) : null}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <Input
                label="City *"
                placeholder="Cairo"
                disabled={isBusy}
                leftAdornment={<MapPin className="h-4 w-4" />}
                error={errors.city?.message}
                {...register("city")}
              />
              <Input
                label="Country *"
                placeholder="Egypt"
                disabled={isBusy}
                error={errors.country?.message}
                {...register("country")}
              />
            </div>

            <div className="space-y-1.5 sm:col-span-2">
              <label htmlFor="company-description" className="block text-sm font-medium text-ink">
                Company description
              </label>
              <textarea
                id="company-description"
                rows={4}
                disabled={isBusy}
                placeholder="Share your company mission, products, and engineering culture (required for complete profile badge)..."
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
          </CardContent>
        </Card>

        <Card padding="lg">
          <CardHeader>
            <CardTitle>Links &amp; Contact (Optional)</CardTitle>
          </CardHeader>

          <CardContent className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Website URL"
              type="url"
              placeholder="https://company.com"
              disabled={isBusy}
              leftAdornment={<Globe className="h-4 w-4" />}
              error={errors.websiteUrl?.message}
              {...register("websiteUrl")}
            />

            <Input
              label="LinkedIn URL"
              type="url"
              placeholder="https://linkedin.com/company/your-company"
              disabled={isBusy}
              leftAdornment={<Link2 className="h-4 w-4" />}
              error={errors.linkedinUrl?.message}
              {...register("linkedinUrl")}
            />

            <Input
              label="Contact email"
              type="email"
              placeholder="hiring@company.com"
              disabled={isBusy}
              leftAdornment={<Mail className="h-4 w-4" />}
              error={errors.contactEmail?.message}
              {...register("contactEmail")}
            />

            <Input
              label="Contact phone"
              type="tel"
              placeholder="+20 100 000 0000"
              disabled={isBusy}
              leftAdornment={<Phone className="h-4 w-4" />}
              error={errors.contactPhone?.message}
              {...register("contactPhone")}
            />
          </CardContent>
        </Card>

        <div className="flex items-center justify-end rounded-2xl border border-line bg-surface p-5 shadow-[var(--shadow-card)]">
          <Button type="submit" size="lg" isLoading={isBusy} disabled={isBusy}>
            {isSubmitting
              ? "Saving..."
              : hasExistingProfile
                ? "Save Company Profile"
                : "Create Company Profile"}
          </Button>
        </div>
      </form>
    </motion.div>
  );
}
