import { z } from "zod";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const userRoleSchema = z.enum(["company", "candidate"], {
  message: "Please select an account type.",
});

export const loginSchema = z.object({
  role: userRoleSchema,
  email: z
    .string()
    .trim()
    .min(1, "Email address is required.")
    .max(254, "Email address is too long.")
    .regex(EMAIL_REGEX, "Please provide a valid email address.")
    .transform((value) => value.toLowerCase()),
  password: z.string().min(1, "Password is required."),
});

export type LoginFormValues = z.infer<typeof loginSchema>;

export const registerSchema = z.object({
  role: userRoleSchema,
  fullName: z
    .string()
    .trim()
    .min(1, "Full name is required.")
    .min(2, "Full name must be between 2 and 100 characters.")
    .max(100, "Full name must be between 2 and 100 characters."),
  email: z
    .string()
    .trim()
    .min(1, "Email address is required.")
    .max(254, "Email address is too long.")
    .regex(EMAIL_REGEX, "Please provide a valid email address.")
    .transform((value) => value.toLowerCase()),
  password: z
    .string()
    .min(1, "Password is required.")
    .min(12, "Password must be at least 12 characters long.")
    .max(128, "Password must not exceed 128 characters.")
    .regex(/[A-Z]/, "Password must contain at least one uppercase letter.")
    .regex(/[a-z]/, "Password must contain at least one lowercase letter.")
    .regex(/[0-9]/, "Password must contain at least one number."),
});

export type RegisterFormValues = z.infer<typeof registerSchema>;

export interface PasswordRequirement {
  id: string;
  label: string;
  test: (password: string) => boolean;
}

export const PASSWORD_REQUIREMENTS: PasswordRequirement[] = [
  {
    id: "length",
    label: "12–128 characters",
    test: (value) => value.length >= 12 && value.length <= 128,
  },
  {
    id: "uppercase",
    label: "One uppercase letter (A–Z)",
    test: (value) => /[A-Z]/.test(value),
  },
  {
    id: "lowercase",
    label: "One lowercase letter (a–z)",
    test: (value) => /[a-z]/.test(value),
  },
  {
    id: "number",
    label: "One number (0–9)",
    test: (value) => /[0-9]/.test(value),
  },
];
