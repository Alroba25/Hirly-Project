import { z } from "zod";
import { EXPERIENCE_RANGES } from "@/features/candidate/types/candidate-profile.types";
import {
  COMPANY_SIZES,
  LOGO_ALLOWED_EXTENSIONS,
  LOGO_ALLOWED_MIME_TYPES,
  LOGO_MAX_SIZE_BYTES,
  LOGO_MAX_SIZE_MB,
} from "@/features/company/types/company.types";
import { EMPLOYMENT_TYPES, WORK_MODES } from "@/features/jobs/types/job.types";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_CHAR_REGEX = /^\+?[0-9\s\-()]{7,20}$/;
const CURRENCY_REGEX = /^[A-Z]{3}$/;

function isValidPhone(value: string): boolean {
  const trimmed = value.trim();
  if (!PHONE_CHAR_REGEX.test(trimmed)) return false;
  const digits = trimmed.replace(/\D/g, "").length;
  return digits >= 7 && digits <= 15;
}

function isValidUrl(value: string, requireHttps = false, hostSuffix?: string): boolean {
  try {
    const parsed = new URL(value);
    const validProtocol = requireHttps
      ? parsed.protocol === "https:"
      : parsed.protocol === "http:" || parsed.protocol === "https:";
    if (!validProtocol) return false;
    if (hostSuffix) {
      const host = parsed.hostname.toLowerCase();
      if (host !== hostSuffix && !host.endsWith(`.${hostSuffix}`)) return false;
    }
    return true;
  } catch {
    return false;
  }
}

export const companyProfileSchema = z.object({
  companyName: z
    .string()
    .trim()
    .min(2, "Company name must be between 2 and 120 characters.")
    .max(120, "Company name must be between 2 and 120 characters."),
  industry: z
    .string()
    .trim()
    .min(2, "Industry must be between 2 and 80 characters.")
    .max(80, "Industry must be between 2 and 80 characters."),
  companySize: z.enum(COMPANY_SIZES, {
    message: "Please select a company size.",
  }),
  city: z
    .string()
    .trim()
    .min(1, "City is required.")
    .max(100, "City must not exceed 100 characters."),
  country: z
    .string()
    .trim()
    .min(1, "Country is required.")
    .max(100, "Country must not exceed 100 characters."),
  description: z
    .string()
    .trim()
    .max(2000, "Description must not exceed 2000 characters."),
  websiteUrl: z
    .string()
    .trim()
    .refine(
      (value) => value === "" || isValidUrl(value),
      "Website URL must be a valid http:// or https:// URL.",
    ),
  linkedinUrl: z
    .string()
    .trim()
    .refine(
      (value) => value === "" || isValidUrl(value, true, "linkedin.com"),
      "LinkedIn URL must be a valid https://linkedin.com URL.",
    ),
  contactEmail: z
    .string()
    .trim()
    .refine(
      (value) => value === "" || (value.length <= 254 && EMAIL_REGEX.test(value)),
      "Please provide a valid contact email address.",
    ),
  contactPhone: z
    .string()
    .trim()
    .refine(
      (value) => value === "" || isValidPhone(value),
      "Please provide a valid contact phone number (7–15 digits).",
    ),
});

export type CompanyProfileFormValues = z.infer<typeof companyProfileSchema>;

export function validateLogoFile(file: File): string | null {
  const lower = file.name.toLowerCase();
  const hasExt = LOGO_ALLOWED_EXTENSIONS.some((ext) => lower.endsWith(ext));
  const hasMime =
    file.type === "" || (LOGO_ALLOWED_MIME_TYPES as readonly string[]).includes(file.type);

  if (!hasExt || !hasMime) {
    return "Unsupported image format. Only PNG, JPEG, and WebP files are allowed.";
  }
  if (file.size === 0) {
    return "Selected image file is empty.";
  }
  if (file.size > LOGO_MAX_SIZE_BYTES) {
    return `Logo size exceeds the maximum allowed limit of ${LOGO_MAX_SIZE_MB}MB.`;
  }
  return null;
}

export const companyJobSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(2, "Job title must be between 2 and 120 characters.")
      .max(120, "Job title must be between 2 and 120 characters."),
    department: z
      .string()
      .trim()
      .min(2, "Department must be between 2 and 80 characters.")
      .max(80, "Department must be between 2 and 80 characters."),
    employmentType: z.enum(EMPLOYMENT_TYPES, {
      message: "Select an employment type.",
    }),
    workMode: z.enum(WORK_MODES, {
      message: "Select a work mode.",
    }),
    experienceRange: z.union([z.enum(EXPERIENCE_RANGES), z.literal("")]),
    city: z.string().trim().max(100, "City must not exceed 100 characters."),
    country: z.string().trim().max(100, "Country must not exceed 100 characters."),
    description: z.string().trim().max(10000, "Description must not exceed 10,000 characters."),
    responsibilitiesText: z.string(),
    requirementsText: z.string(),
    skills: z.array(z.string().trim().min(1).max(50)).max(30, "Maximum 30 skills allowed."),
    includeSalary: z.boolean(),
    salaryMin: z.string().trim(),
    salaryMax: z.string().trim(),
    salaryCurrency: z.string().trim(),
    salaryVisible: z.boolean(),
    applicationDeadline: z.string().trim(),
  })
  .superRefine((data, ctx) => {
    const hasCity = data.city.length > 0;
    const hasCountry = data.country.length > 0;
    if (hasCity !== hasCountry) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: [hasCity ? "country" : "city"],
        message: "Provide both city and country, or leave both blank.",
      });
    }

    if (data.includeSalary) {
      const min = Number(data.salaryMin);
      const max = Number(data.salaryMax);
      if (data.salaryMin === "" || !Number.isFinite(min) || min < 0) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["salaryMin"],
          message: "Enter a valid non-negative minimum salary.",
        });
      }
      if (data.salaryMax === "" || !Number.isFinite(max) || max < 0) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["salaryMax"],
          message: "Enter a valid non-negative maximum salary.",
        });
      }
      if (Number.isFinite(min) && Number.isFinite(max) && max < min) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["salaryMax"],
          message: "Maximum salary must be greater than or equal to minimum salary.",
        });
      }
      if (!CURRENCY_REGEX.test(data.salaryCurrency.toUpperCase())) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["salaryCurrency"],
          message: "Currency must be a 3-letter ISO code (e.g. USD, EGP, EUR).",
        });
      }
    }

    if (data.applicationDeadline) {
      const parsed = new Date(data.applicationDeadline);
      if (Number.isNaN(parsed.getTime()) || parsed.getTime() <= Date.now()) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["applicationDeadline"],
          message: "Application deadline must be a future date.",
        });
      }
    }
  });

export type CompanyJobFormValues = z.infer<typeof companyJobSchema>;

export function parseMultilineList(text: string, maxItems = 30, maxLen = 300): string[] {
  return text
    .split(/\r?\n/)
    .map((line) => line.replace(/^[-•*]\s*/, "").trim())
    .filter(Boolean)
    .slice(0, maxItems)
    .map((item) => item.slice(0, maxLen));
}
