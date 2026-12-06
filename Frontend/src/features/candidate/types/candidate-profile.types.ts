export const EXPERIENCE_RANGES = [
  "0-1",
  "1-2",
  "2-3",
  "3-5",
  "5-7",
  "7-10",
  "10+",
] as const;

export type ExperienceRange = (typeof EXPERIENCE_RANGES)[number];

export const EXPERIENCE_RANGE_OPTIONS: ReadonlyArray<{
  value: ExperienceRange;
  label: string;
}> = [
  { value: "0-1", label: "0–1 years (Entry / Junior)" },
  { value: "1-2", label: "1–2 years" },
  { value: "2-3", label: "2–3 years" },
  { value: "3-5", label: "3–5 years (Mid-level)" },
  { value: "5-7", label: "5–7 years (Senior)" },
  { value: "7-10", label: "7–10 years (Lead / Staff)" },
  { value: "10+", label: "10+ years (Principal / Executive)" },
];

export const CV_ALLOWED_EXTENSIONS = [".pdf", ".doc", ".docx"] as const;

export const CV_ALLOWED_MIME_TYPES = [
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
] as const;

export const CV_MAX_SIZE_MB = 5;
export const CV_MAX_SIZE_BYTES = CV_MAX_SIZE_MB * 1024 * 1024;

export interface CandidateLocation {
  city: string;
  country: string;
}

export interface CandidateCv {
  originalName: string;
  storageProvider: "local" | "s3" | "cloudinary";
  mimeType: string;
  sizeBytes: number;
  uploadedAt: string;
  parseStatus: "pending" | "processing" | "completed" | "failed";
}

export interface CandidateProfile {
  _id: string;
  user: string;
  phoneNumber: string;
  location: CandidateLocation;
  primaryJobTitle: string;
  experienceRange: ExperienceRange;
  skills: string[];
  linkedinUrl: string | null;
  websiteUrl: string | null;
  cv: CandidateCv | null;
  isProfileComplete: boolean;
  profileCompletedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CandidateProfileResponseData {
  profile: CandidateProfile;
}

export interface CreateCandidateProfilePayload {
  phoneNumber: string;
  location: CandidateLocation;
  primaryJobTitle: string;
  experienceRange: ExperienceRange;
  skills: string[];
  linkedinUrl?: string | null;
  websiteUrl?: string | null;
}

export type UpdateCandidateProfilePayload = Partial<CreateCandidateProfilePayload>;
