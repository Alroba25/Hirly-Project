"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Controller, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { motion } from "framer-motion";
import {
  AlertCircle,
  ArrowRight,
  Briefcase,
  CheckCircle2,
  Globe,
  Link2,
  MapPin,
  Phone,
  Sparkles,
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
import { useAuth } from "@/providers/auth-provider";
import { AUTH_ROUTES } from "@/features/auth/utils/auth-redirect";
import { CvUploadDropzone } from "@/features/candidate/components/cv-upload-dropzone";
import { SkillsInput } from "@/features/candidate/components/skills-input";
import {
  candidateProfileSchema,
  type CandidateProfileFormValues,
} from "@/features/candidate/schemas/candidate-profile.schema";
import {
  candidateProfileQueryKeys,
  createCandidateProfile,
  downloadCandidateCv,
  fetchCandidateProfile,
  updateCandidateProfile,
  uploadCandidateCv,
} from "@/features/candidate/services/candidate-profile.service";
import {
  EXPERIENCE_RANGE_OPTIONS,
  type CandidateProfile,
  type CreateCandidateProfilePayload,
} from "@/features/candidate/types/candidate-profile.types";
import { cn } from "@/utils/cn";

function toFormValues(profile: CandidateProfile): CandidateProfileFormValues {
  return {
    phoneNumber: profile.phoneNumber ?? "",
    city: profile.location?.city ?? "",
    country: profile.location?.country ?? "",
    primaryJobTitle: profile.primaryJobTitle ?? "",
    experienceRange: profile.experienceRange,
    skills: profile.skills ?? [],
    linkedinUrl: profile.linkedinUrl ?? "",
    websiteUrl: profile.websiteUrl ?? "",
  };
}

function toPayload(values: CandidateProfileFormValues): CreateCandidateProfilePayload {
  return {
    phoneNumber: values.phoneNumber.trim(),
    location: {
      city: values.city.trim(),
      country: values.country.trim(),
    },
    primaryJobTitle: values.primaryJobTitle.trim(),
    experienceRange: values.experienceRange,
    skills: values.skills,
    linkedinUrl: values.linkedinUrl.trim() ? values.linkedinUrl.trim() : null,
    websiteUrl: values.websiteUrl.trim() ? values.websiteUrl.trim() : null,
  };
}

export function CandidateProfileSetupForm() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { user, profileCompleted, refreshSession } = useAuth();

  const [pendingCvFile, setPendingCvFile] = useState<File | null>(null);
  const [cvError, setCvError] = useState<string | null>(null);
  const [isUploadingCv, setIsUploadingCv] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [isDownloadingCv, setIsDownloadingCv] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [feedbackBanner, setFeedbackBanner] = useState<{
    tone: "success" | "info";
    message: string;
  } | null>(null);

  const hydratedProfileIdRef = useRef<string | null>(null);

  const profileQuery = useQuery<CandidateProfile | null>({
    queryKey: candidateProfileQueryKeys.detail(),
    queryFn: fetchCandidateProfile,
    staleTime: 60 * 1000,
    retry: 1,
  });

  const profile = profileQuery.data ?? null;
  const hasExistingProfile = Boolean(profile);

  const {
    control,
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<CandidateProfileFormValues>({
    resolver: zodResolver(candidateProfileSchema),
    defaultValues: {
      phoneNumber: "",
      city: "",
      country: "",
      primaryJobTitle: "",
      experienceRange: "1-2",
      skills: [],
      linkedinUrl: "",
      websiteUrl: "",
    },
  });

  useEffect(() => {
    if (profile && hydratedProfileIdRef.current !== profile._id) {
      hydratedProfileIdRef.current = profile._id;
      reset(toFormValues(profile));
    }
  }, [profile, reset]);

  const watchedValues = useWatch({ control });

  const isBusy = isSubmitting || isUploadingCv;

  const handleCvSelected = async (file: File) => {
    setCvError(null);
    setServerError(null);
    setFeedbackBanner(null);

    // Backend requires the CandidateProfile document to exist before PUT /candidate/profile/cv.
    if (!hasExistingProfile) {
      setPendingCvFile(file);
      return;
    }

    const wasAlreadyComplete = Boolean(profile?.isProfileComplete || profileCompleted);
    setPendingCvFile(file);
    setIsUploadingCv(true);
    setUploadProgress(0);

    try {
      const updatedProfile = await uploadCandidateCv(file, setUploadProgress);
      queryClient.setQueryData(candidateProfileQueryKeys.detail(), updatedProfile);
      setPendingCvFile(null);

      const freshSession = await refreshSession();

      if (freshSession?.profileCompleted && !wasAlreadyComplete) {
        setFeedbackBanner({
          tone: "success",
          message: "CV uploaded and profile completed! Redirecting to your Candidate Workspace...",
        });
        router.replace(AUTH_ROUTES.candidateWorkspace);
      } else {
        setFeedbackBanner({
          tone: "success",
          message: "CV uploaded successfully.",
        });
      }
    } catch (error) {
      setPendingCvFile(null);
      setCvError(
        error instanceof ApiError
          ? error.message
          : "Unable to upload your CV. Please try again.",
      );
    } finally {
      setIsUploadingCv(false);
      setUploadProgress(0);
    }
  };

  const handleDownloadCv = async () => {
    if (!profile?.cv || isDownloadingCv) return;
    setCvError(null);
    setIsDownloadingCv(true);

    try {
      await downloadCandidateCv(profile.cv.originalName);
    } catch (error) {
      setCvError(
        error instanceof ApiError
          ? error.message
          : "Unable to download your CV right now.",
      );
    } finally {
      setIsDownloadingCv(false);
    }
  };

  const onSubmit = async (values: CandidateProfileFormValues) => {
    setServerError(null);
    setCvError(null);
    setFeedbackBanner(null);

    const wasAlreadyComplete = Boolean(profile?.isProfileComplete || profileCompleted);
    const payload = toPayload(values);

    try {
      let savedProfile: CandidateProfile;

      if (hasExistingProfile) {
        savedProfile = await updateCandidateProfile(payload);
      } else {
        savedProfile = await createCandidateProfile(payload);
      }

      queryClient.setQueryData(candidateProfileQueryKeys.detail(), savedProfile);

      if (pendingCvFile) {
        setIsUploadingCv(true);
        setUploadProgress(0);
        try {
          savedProfile = await uploadCandidateCv(pendingCvFile, setUploadProgress);
          queryClient.setQueryData(candidateProfileQueryKeys.detail(), savedProfile);
          setPendingCvFile(null);
        } catch (cvUploadError) {
          setCvError(
            cvUploadError instanceof ApiError
              ? cvUploadError.message
              : "Your profile details were saved, but CV upload failed. Please try uploading again.",
          );
          await refreshSession();
          return;
        } finally {
          setIsUploadingCv(false);
          setUploadProgress(0);
        }
      }

      const freshSession = await refreshSession();

      if (freshSession?.profileCompleted === true) {
        if (!wasAlreadyComplete) {
          setFeedbackBanner({
            tone: "success",
            message: "Profile completed! Redirecting to your Candidate Workspace...",
          });
          router.replace(AUTH_ROUTES.candidateWorkspace);
        } else {
          setFeedbackBanner({
            tone: "success",
            message: "Your candidate profile has been updated.",
          });
        }
      } else {
        setFeedbackBanner({
          tone: "info",
          message:
            "Profile details saved. Upload your CV above to complete your profile and unlock your Candidate Workspace.",
        });
      }
    } catch (error) {
      setServerError(
        error instanceof ApiError
          ? error.message
          : "Unable to save your profile right now. Please try again.",
      );
    }
  };

  if (profileQuery.isPending) {
    return (
      <LoadingState
        title="Loading your profile..."
        description="Checking your saved candidate details and CV status."
      />
    );
  }

  if (profileQuery.isError) {
    const message =
      profileQuery.error instanceof ApiError
        ? profileQuery.error.message
        : "We couldn't load your candidate profile.";

    return (
      <ErrorState
        title="Unable to load profile"
        description={message}
        onRetry={() => void profileQuery.refetch()}
      />
    );
  }

  const checklist = [
    {
      label: "Contact & Location",
      done: Boolean(
        watchedValues.phoneNumber?.trim() &&
          watchedValues.city?.trim() &&
          watchedValues.country?.trim(),
      ),
    },
    {
      label: "Role & Experience",
      done: Boolean(
        watchedValues.primaryJobTitle?.trim() &&
          watchedValues.primaryJobTitle.trim().length >= 2 &&
          watchedValues.experienceRange,
      ),
    },
    {
      label: "Skills",
      done: Boolean(watchedValues.skills && watchedValues.skills.length >= 1),
    },
    {
      label: "CV Uploaded",
      done: Boolean(profile?.cv || pendingCvFile),
    },
  ];

  const completedStepsCount = checklist.filter((item) => item.done).length;
  const isBackendComplete = Boolean(profileCompleted || profile?.isProfileComplete);

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
      className="space-y-6"
    >
      {/* Onboarding Header */}
      <div className="rounded-2xl border border-line bg-surface p-6 shadow-card sm:p-7">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant={isBackendComplete ? "accent" : "brand"} dot>
                {isBackendComplete
                  ? "Profile Complete"
                  : "Candidate Onboarding"}
              </Badge>
              <span className="font-mono text-xs text-ink-muted">
                {completedStepsCount}/4 sections ready
              </span>
            </div>

            <h1 className="mt-3 font-display text-2xl font-bold tracking-tight text-ink sm:text-3xl">
              {isBackendComplete
                ? "Manage your candidate profile"
                : `Complete your profile${user?.fullName ? `, ${user.fullName.split(" ")[0]}` : ""}`}
            </h1>
            <p className="mt-1.5 max-w-2xl text-sm text-ink-secondary">
              Hirely uses your profile details and CV to generate relevant
              interview questions and present your experience clearly to hiring
              teams.
            </p>
          </div>

          {isBackendComplete ? (
            <Link
              href={AUTH_ROUTES.candidateWorkspace}
              className={buttonClasses({
                variant: "primary",
                size: "md",
                className: "shrink-0 whitespace-nowrap",
              })}
            >
              <span>Go to Workspace</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          ) : null}
        </div>

        {/* Completion checklist strip */}
        <div className="mt-5 grid grid-cols-2 gap-2.5 border-t border-line pt-5 sm:grid-cols-4">
          {checklist.map((item) => (
            <div
              key={item.label}
              className={cn(
                "flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-medium transition-colors",
                item.done
                  ? "border-accent-border bg-accent-soft/60 text-accent-hover"
                  : "border-line bg-surface-subtle text-ink-muted",
              )}
            >
              <CheckCircle2
                className={cn(
                  "h-3.5 w-3.5 shrink-0",
                  item.done ? "text-accent" : "text-line-strong",
                )}
              />
              <span className="truncate">{item.label}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Feedback banners */}
      {serverError ? (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-2xl border border-red-200 bg-danger-soft px-4 py-3.5 text-sm text-red-700"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-danger" />
          <span>{serverError}</span>
        </div>
      ) : null}

      {feedbackBanner ? (
        <div
          role="status"
          className={cn(
            "flex items-start gap-2.5 rounded-2xl border px-4 py-3.5 text-sm",
            feedbackBanner.tone === "success"
              ? "border-accent-border bg-accent-soft text-ink"
              : "border-brand-border bg-brand-soft text-ink",
          )}
        >
          {feedbackBanner.tone === "success" ? (
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
          ) : (
            <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-brand" />
          )}
          <span>{feedbackBanner.message}</span>
        </div>
      ) : null}

      {/* Section 1: CV Upload */}
      <Card variant="default" padding="lg">
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <CardTitle>Resume / CV</CardTitle>
              <CardDescription>
                Upload your latest CV in PDF, DOC, or DOCX format (up to 5MB).
                Required to complete your profile.
              </CardDescription>
            </div>
            <Badge variant={profile?.cv ? "accent" : "neutral"}>
              {profile?.cv ? "On file" : "Required"}
            </Badge>
          </div>
        </CardHeader>

        <CardContent>
          <CvUploadDropzone
            existingCv={profile?.cv ?? null}
            pendingFile={pendingCvFile}
            isUploading={isUploadingCv}
            uploadProgress={uploadProgress}
            isDownloading={isDownloadingCv}
            error={cvError}
            disabled={isSubmitting}
            hasExistingProfile={hasExistingProfile}
            onFileSelected={handleCvSelected}
            onClearPendingFile={() => setPendingCvFile(null)}
            onDownloadExistingCv={handleDownloadCv}
            onValidationError={setCvError}
          />
        </CardContent>
      </Card>

      {/* Section 2–4: Profile Details Form */}
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6" noValidate>
        {/* Contact & Location */}
        <Card variant="default" padding="lg">
          <CardHeader>
            <CardTitle>Contact &amp; Location</CardTitle>
            <CardDescription>
              How companies can reach you and where you are based.
            </CardDescription>
          </CardHeader>

          <CardContent className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <Input
                label="Phone number *"
                type="tel"
                autoComplete="tel"
                placeholder="+1 (555) 234-5678"
                helperText="Include country code if applicable (7–15 digits)."
                disabled={isBusy}
                leftAdornment={<Phone className="h-4 w-4" />}
                error={errors.phoneNumber?.message}
                {...register("phoneNumber")}
              />
            </div>

            <Input
              label="City *"
              type="text"
              autoComplete="address-level2"
              placeholder="Cairo"
              disabled={isBusy}
              leftAdornment={<MapPin className="h-4 w-4" />}
              error={errors.city?.message}
              {...register("city")}
            />

            <Input
              label="Country *"
              type="text"
              autoComplete="country-name"
              placeholder="Egypt"
              disabled={isBusy}
              leftAdornment={<Globe className="h-4 w-4" />}
              error={errors.country?.message}
              {...register("country")}
            />
          </CardContent>
        </Card>

        {/* Role, Experience & Skills */}
        <Card variant="default" padding="lg">
          <CardHeader>
            <CardTitle>Professional Background</CardTitle>
            <CardDescription>
              Highlight your primary role, experience level, and core skills.
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-5">
            <div className="grid gap-4 sm:grid-cols-2">
              <Input
                label="Primary job title *"
                type="text"
                placeholder="Frontend Engineer"
                disabled={isBusy}
                leftAdornment={<Briefcase className="h-4 w-4" />}
                error={errors.primaryJobTitle?.message}
                {...register("primaryJobTitle")}
              />

              <div className="w-full space-y-1.5">
                <label
                  htmlFor="candidate-experience-range"
                  className="block text-sm font-medium text-ink"
                >
                  Years of experience *
                </label>
                <select
                  id="candidate-experience-range"
                  disabled={isBusy}
                  aria-invalid={Boolean(errors.experienceRange)}
                  className={cn(
                    "h-11 w-full rounded-xl border bg-surface px-3.5 text-sm text-ink",
                    "transition-colors duration-150",
                    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/25 focus-visible:border-brand",
                    "disabled:cursor-not-allowed disabled:bg-surface-subtle disabled:text-ink-muted",
                    errors.experienceRange
                      ? "border-danger focus-visible:border-danger focus-visible:ring-danger/20"
                      : "border-line hover:border-line-strong",
                  )}
                  {...register("experienceRange")}
                >
                  {EXPERIENCE_RANGE_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
                {errors.experienceRange?.message ? (
                  <p role="alert" className="text-xs font-medium text-danger">
                    {errors.experienceRange.message}
                  </p>
                ) : null}
              </div>
            </div>

            <Controller
              control={control}
              name="skills"
              render={({ field }) => (
                <SkillsInput
                  value={field.value}
                  onChange={field.onChange}
                  disabled={isBusy}
                  error={errors.skills?.message}
                />
              )}
            />
          </CardContent>
        </Card>

        {/* Optional Links */}
        <Card variant="default" padding="lg">
          <CardHeader>
            <CardTitle>Links (Optional)</CardTitle>
            <CardDescription>
              Share your LinkedIn profile or portfolio website if available.
            </CardDescription>
          </CardHeader>

          <CardContent className="grid gap-4 sm:grid-cols-2">
            <Input
              label="LinkedIn URL"
              type="url"
              placeholder="https://linkedin.com/in/your-handle"
              helperText="Must be a valid https://linkedin.com URL."
              disabled={isBusy}
              leftAdornment={<Link2 className="h-4 w-4" />}
              error={errors.linkedinUrl?.message}
              {...register("linkedinUrl")}
            />

            <Input
              label="Portfolio / Website URL"
              type="url"
              placeholder="https://yourportfolio.dev"
              helperText="Must start with http:// or https://."
              disabled={isBusy}
              leftAdornment={<Globe className="h-4 w-4" />}
              error={errors.websiteUrl?.message}
              {...register("websiteUrl")}
            />
          </CardContent>
        </Card>

        {/* Submit Action Bar */}
        <div className="flex flex-col-reverse items-stretch justify-between gap-3 rounded-2xl border border-line bg-surface p-5 shadow-card sm:flex-row sm:items-center">
          <p className="text-xs text-ink-secondary">
            {isBackendComplete
              ? "Changes are saved directly to your Hirely candidate profile."
              : "All required fields and a CV upload are needed to complete your profile."}
          </p>

          <Button
            type="submit"
            size="lg"
            isLoading={isBusy}
            disabled={isBusy}
            rightIcon={<ArrowRight className="h-4 w-4" />}
          >
            {isUploadingCv
              ? `Uploading CV (${uploadProgress}%)...`
              : isSubmitting
                ? "Saving profile..."
                : isBackendComplete
                  ? "Save Profile Changes"
                  : pendingCvFile || profile?.cv
                    ? "Complete Profile"
                    : "Save Profile Details"}
          </Button>
        </div>
      </form>
    </motion.div>
  );
}
