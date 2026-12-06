import { z } from "zod";
import {
  CV_ALLOWED_EXTENSIONS,
  CV_ALLOWED_MIME_TYPES,
  CV_MAX_SIZE_BYTES,
  CV_MAX_SIZE_MB,
  EXPERIENCE_RANGES,
} from "@/features/candidate/types/candidate-profile.types";

const PHONE_CHAR_REGEX = /^\+?[0-9\s\-()]{7,20}$/;

function isValidPhoneNumber(value: string): boolean {
  const trimmed = value.trim();
  if (!PHONE_CHAR_REGEX.test(trimmed)) return false;
  const digitCount = trimmed.replace(/\D/g, "").length;
  return digitCount >= 7 && digitCount <= 15;
}

function isValidLinkedinUrl(value: string): boolean {
  try {
    const url = new URL(value);
    if (url.protocol !== "https:") return false;
    const host = url.hostname.toLowerCase();
    return host === "linkedin.com" || host.endsWith(".linkedin.com");
  } catch {
    return false;
  }
}

function isValidWebsiteUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

export const candidateProfileSchema = z.object({
  phoneNumber: z
    .string()
    .trim()
    .min(1, "Phone number is required.")
    .refine(isValidPhoneNumber, "Please provide a valid phone number (7–15 digits)."),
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
  primaryJobTitle: z
    .string()
    .trim()
    .min(1, "Primary job title is required.")
    .min(2, "Primary job title must be between 2 and 120 characters.")
    .max(120, "Primary job title must be between 2 and 120 characters."),
  experienceRange: z.enum(EXPERIENCE_RANGES, {
    message: "Please select your years of experience.",
  }),
  skills: z
    .array(
      z
        .string()
        .trim()
        .min(1, "Skill cannot be empty.")
        .max(50, "Each skill must not exceed 50 characters."),
    )
    .min(1, "Add at least one skill.")
    .max(50, "You can add up to 50 skills."),
  linkedinUrl: z
    .string()
    .trim()
    .refine(
      (value) => value === "" || isValidLinkedinUrl(value),
      "LinkedIn URL must be a valid https://linkedin.com URL.",
    ),
  websiteUrl: z
    .string()
    .trim()
    .refine(
      (value) => value === "" || isValidWebsiteUrl(value),
      "Website URL must be a valid http:// or https:// URL.",
    ),
});

export type CandidateProfileFormValues = z.infer<typeof candidateProfileSchema>;

export function validateCvFile(file: File): string | null {
  const lowerName = file.name.toLowerCase();
  const hasAllowedExtension = CV_ALLOWED_EXTENSIONS.some((ext) => lowerName.endsWith(ext));
  const hasAllowedMime =
    file.type === "" ||
    (CV_ALLOWED_MIME_TYPES as readonly string[]).includes(file.type);

  if (!hasAllowedExtension || !hasAllowedMime) {
    return "Unsupported file format. Only PDF, DOC, and DOCX files are allowed.";
  }

  if (file.size === 0) {
    return "The selected file is empty. Please choose a valid CV file.";
  }

  if (file.size > CV_MAX_SIZE_BYTES) {
    return `File size exceeds the maximum allowed limit of ${CV_MAX_SIZE_MB}MB.`;
  }

  return null;
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}
