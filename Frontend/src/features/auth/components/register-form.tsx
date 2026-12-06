"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Controller, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { motion } from "framer-motion";
import {
  AlertCircle,
  ArrowRight,
  Check,
  CheckCircle2,
  Eye,
  EyeOff,
  Lock,
  Mail,
  User,
} from "lucide-react";
import { Button, Input } from "@/components/ui";
import { ApiError } from "@/lib/api-error";
import { useAuth } from "@/providers/auth-provider";
import { GuestOnlyRoute } from "@/features/auth/components/auth-guard";
import { RoleSelector } from "@/features/auth/components/role-selector";
import {
  PASSWORD_REQUIREMENTS,
  registerSchema,
  type RegisterFormValues,
} from "@/features/auth/schemas/auth.schemas";
import { AUTH_ROUTES, getPostAuthRedirectPath } from "@/features/auth/utils/auth-redirect";
import { cn } from "@/utils/cn";

export function RegisterForm() {
  const router = useRouter();
  const { register: registerUser } = useAuth();
  const [showPassword, setShowPassword] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const {
    control,
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      role: "company",
      fullName: "",
      email: "",
      password: "",
    },
  });

  const watchedPassword = useWatch({
    control,
    name: "password",
    defaultValue: "",
  });

  const onSubmit = async (values: RegisterFormValues) => {
    setServerError(null);
    setSuccessMessage(null);

    try {
      const session = await registerUser({
        fullName: values.fullName,
        email: values.email,
        password: values.password,
        role: values.role,
      });

      setSuccessMessage("Account created successfully. Preparing your workspace...");
      router.replace(getPostAuthRedirectPath(session));
    } catch (error) {
      if (error instanceof ApiError) {
        setServerError(error.message);
      } else {
        setServerError("Unable to create your account right now. Please try again.");
      }
    }
  };

  return (
    <GuestOnlyRoute>
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
      >
        <div>
          <h1 className="font-display text-3xl font-bold tracking-tight text-ink">
            Create your account
          </h1>
          <p className="mt-2 text-sm text-ink-secondary">
            Get started with structured, evidence-based hiring on Hirely.
          </p>
        </div>

        {serverError ? (
          <div
            role="alert"
            className="mt-6 flex items-start gap-2.5 rounded-xl border border-red-200 bg-danger-soft px-4 py-3 text-sm text-red-700"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-danger" />
            <span>{serverError}</span>
          </div>
        ) : null}

        {successMessage ? (
          <div
            role="status"
            className="mt-6 flex items-start gap-2.5 rounded-xl border border-accent-border bg-accent-soft px-4 py-3 text-sm text-ink"
          >
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
            <span>{successMessage}</span>
          </div>
        ) : null}

        <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4" noValidate>
          <Controller
            control={control}
            name="role"
            render={({ field }) => (
              <RoleSelector
                value={field.value}
                onChange={field.onChange}
                disabled={isSubmitting}
                error={errors.role?.message}
                companyLabel="Company"
                candidateLabel="Candidate"
              />
            )}
          />

          <Input
            label="Full name"
            type="text"
            autoComplete="name"
            placeholder="Alex Rivera"
            disabled={isSubmitting}
            leftAdornment={<User className="h-4 w-4" />}
            error={errors.fullName?.message}
            {...register("fullName")}
          />

          <Input
            label="Email address"
            type="email"
            autoComplete="email"
            placeholder="alex@company.com"
            disabled={isSubmitting}
            leftAdornment={<Mail className="h-4 w-4" />}
            error={errors.email?.message}
            {...register("email")}
          />

          <div className="space-y-2.5">
            <Input
              label="Password"
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              placeholder="Create a strong password"
              disabled={isSubmitting}
              leftAdornment={<Lock className="h-4 w-4" />}
              rightAdornment={
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  aria-pressed={showPassword}
                  className="rounded-md p-1 text-ink-muted transition-colors hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/30"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              }
              error={errors.password?.message}
              {...register("password")}
            />

            <div className="rounded-xl border border-line bg-surface-subtle p-3">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                Password requirements
              </p>
              <ul className="mt-2 grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                {PASSWORD_REQUIREMENTS.map((req) => {
                  const satisfied = watchedPassword.length > 0 && req.test(watchedPassword);
                  return (
                    <li
                      key={req.id}
                      className={cn(
                        "flex items-center gap-1.5 text-xs transition-colors",
                        satisfied ? "font-medium text-accent-hover" : "text-ink-muted",
                      )}
                    >
                      <span
                        aria-hidden="true"
                        className={cn(
                          "flex h-4 w-4 shrink-0 items-center justify-center rounded-full border transition-colors",
                          satisfied
                            ? "border-accent bg-accent text-white"
                            : "border-line-strong bg-surface",
                        )}
                      >
                        <Check className="h-2.5 w-2.5" />
                      </span>
                      <span>{req.label}</span>
                    </li>
                  );
                })}
              </ul>
            </div>
          </div>

          <Button
            type="submit"
            fullWidth
            size="lg"
            isLoading={isSubmitting}
            disabled={isSubmitting || Boolean(successMessage)}
            rightIcon={<ArrowRight className="h-4 w-4" />}
          >
            {isSubmitting ? "Creating account..." : "Create account"}
          </Button>
        </form>

        <p className="mt-6 text-center text-sm text-ink-secondary">
          Already have an account?{" "}
          <Link
            href={AUTH_ROUTES.login}
            className="font-semibold text-brand transition-colors hover:text-brand-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/30 rounded"
          >
            Sign in
          </Link>
        </p>
      </motion.div>
    </GuestOnlyRoute>
  );
}
