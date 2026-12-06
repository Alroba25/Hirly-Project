"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { motion } from "framer-motion";
import { AlertCircle, ArrowRight, CheckCircle2, Eye, EyeOff, Lock, Mail } from "lucide-react";
import { Button, Input } from "@/components/ui";
import { ApiError } from "@/lib/api-error";
import { useAuth } from "@/providers/auth-provider";
import { GuestOnlyRoute } from "@/features/auth/components/auth-guard";
import { RoleSelector } from "@/features/auth/components/role-selector";
import { loginSchema, type LoginFormValues } from "@/features/auth/schemas/auth.schemas";
import {
  AUTH_ROUTES,
  readNextParamFromWindow,
  resolveSafeReturnPath,
} from "@/features/auth/utils/auth-redirect";

export function LoginForm() {
  const router = useRouter();
  const { login } = useAuth();
  const [showPassword, setShowPassword] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const {
    control,
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      role: "company",
      email: "",
      password: "",
    },
  });

  const onSubmit = async (values: LoginFormValues) => {
    setServerError(null);
    setSuccessMessage(null);

    try {
      const session = await login({
        email: values.email,
        password: values.password,
        role: values.role,
      });

      setSuccessMessage("Signed in successfully. Redirecting to your workspace...");
      router.replace(resolveSafeReturnPath(readNextParamFromWindow(), session));
    } catch (error) {
      if (error instanceof ApiError) {
        setServerError(error.message);
      } else {
        setServerError("Unable to sign in right now. Please try again.");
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
            Welcome back
          </h1>
          <p className="mt-2 text-sm text-ink-secondary">
            Sign in to continue to your Hirely workspace.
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

        <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-5" noValidate>
          <Controller
            control={control}
            name="role"
            render={({ field }) => (
              <RoleSelector
                value={field.value}
                onChange={field.onChange}
                disabled={isSubmitting}
                error={errors.role?.message}
                companyLabel="HR / Company"
                candidateLabel="Candidate"
              />
            )}
          />

          <Input
            label="Email address"
            type="email"
            autoComplete="email"
            placeholder="you@company.com"
            disabled={isSubmitting}
            leftAdornment={<Mail className="h-4 w-4" />}
            error={errors.email?.message}
            {...register("email")}
          />

          <Input
            label="Password"
            type={showPassword ? "text" : "password"}
            autoComplete="current-password"
            placeholder="Enter your password"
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

          <Button
            type="submit"
            fullWidth
            size="lg"
            isLoading={isSubmitting}
            disabled={isSubmitting || Boolean(successMessage)}
            rightIcon={<ArrowRight className="h-4 w-4" />}
          >
            {isSubmitting ? "Signing in..." : "Sign in"}
          </Button>
        </form>

        <p className="mt-6 text-center text-sm text-ink-secondary">
          New to Hirely?{" "}
          <Link
            href={AUTH_ROUTES.register}
            className="font-semibold text-brand transition-colors hover:text-brand-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/30 rounded"
          >
            Create an account
          </Link>
        </p>
      </motion.div>
    </GuestOnlyRoute>
  );
}
