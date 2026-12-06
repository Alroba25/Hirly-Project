export const QUESTION_CATEGORIES = [
  "technical",
  "experience",
  "behavioral",
  "problem_solving",
  "role_specific",
] as const;

export type QuestionCategory = (typeof QUESTION_CATEGORIES)[number];

export const QUESTION_CATEGORY_LABELS: Record<QuestionCategory, string> = {
  technical: "Technical",
  experience: "Experience",
  behavioral: "Behavioral",
  problem_solving: "Problem Solving",
  role_specific: "Role Specific",
};

export const QUESTION_DIFFICULTIES = ["easy", "medium", "hard"] as const;

export type QuestionDifficulty = (typeof QUESTION_DIFFICULTIES)[number];

export const QUESTION_DIFFICULTY_LABELS: Record<QuestionDifficulty, string> = {
  easy: "Easy",
  medium: "Medium",
  hard: "Hard",
};

export const INTERVIEW_STATUSES = ["in_progress", "submitted"] as const;
export type InterviewStatus = (typeof INTERVIEW_STATUSES)[number];

export const AI_SCREENING_STATUSES = [
  "not_started",
  "pending",
  "processing",
  "completed",
  "failed",
] as const;

export type AiScreeningStatus = (typeof AI_SCREENING_STATUSES)[number];

export const VIDEO_MAX_SIZE_MB = 50;
export const VIDEO_MAX_SIZE_BYTES = VIDEO_MAX_SIZE_MB * 1024 * 1024;

export interface InterviewQuestionItem {
  _id?: string;
  questionId?: string | null;
  order: number;
  questionText: string;
  category: QuestionCategory;
  difficulty: QuestionDifficulty;
  focusSkill: string | null;
  estimatedDurationSeconds: number;
}

export interface CandidateQuestionSet {
  _id: string;
  application: string;
  job: string;
  questions: InterviewQuestionItem[];
  createdAt: string;
}

export interface InterviewVideoMetadata {
  originalName: string;
  storageProvider: "local" | "s3" | "cloudinary";
  mimeType: "video/mp4" | "video/webm" | "video/quicktime";
  sizeBytes: number;
  uploadedAt: string;
}

export interface MicroInterviewSession {
  _id: string;
  application: string;
  questionSet: string;
  job: string;
  company: string;
  candidateUser: string;
  status: InterviewStatus;
  questionsSnapshot: InterviewQuestionItem[];
  video: InterviewVideoMetadata | null;
  startedAt: string;
  submittedAt: string | null;
  aiScreeningStatus: AiScreeningStatus;
  createdAt: string;
  updatedAt: string;
}

export interface CandidateQuestionSetResponseData {
  questionSet: CandidateQuestionSet;
}

export interface StartInterviewResponseData {
  session: MicroInterviewSession;
  alreadyStarted: boolean;
}

export interface InterviewSessionResponseData {
  session: MicroInterviewSession;
}
