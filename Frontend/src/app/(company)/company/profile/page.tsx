import type { Metadata } from "next";
import { CompanyProfileForm } from "@/features/company/components/company-profile-form";

export const metadata: Metadata = {
  title: "Company Profile",
  description: "Manage your Hirely company profile details and brand logo.",
};

export default function CompanyProfilePage() {
  return <CompanyProfileForm />;
}
