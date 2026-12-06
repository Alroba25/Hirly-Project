import type { Metadata } from "next";
import { RootEntryGate } from "@/features/auth/components/root-entry-gate";

export const metadata: Metadata = {
  title: "Hirely — AI-Powered Hiring Platform",
  description: "Sign in to your Hirely Candidate or Company workspace.",
};

export default function RootPage() {
  return <RootEntryGate />;
}
