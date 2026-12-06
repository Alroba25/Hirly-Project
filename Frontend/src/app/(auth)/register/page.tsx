import type { Metadata } from "next";
import { RegisterForm } from "@/features/auth/components/register-form";

export const metadata: Metadata = {
  title: "Create Account",
  description: "Create a Hirely Company or Candidate account.",
};

export default function RegisterPage() {
  return <RegisterForm />;
}
