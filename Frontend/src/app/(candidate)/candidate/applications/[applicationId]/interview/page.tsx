import type { Metadata } from "next";
import dynamic from "next/dynamic";
import { LoadingState } from "@/components/ui";

const MicroInterviewStudio = dynamic(
  () =>
    import("@/features/interviews/components/micro-interview-studio").then(
      (mod) => mod.MicroInterviewStudio,
    ),
  {
    loading: () => (
      <LoadingState
        title="Loading Micro-Interview Studio..."
        description="Preparing camera, audio, and question prompts."
      />
    ),
  },
);

export const metadata: Metadata = {
  title: "Video Micro-Interview",
  description: "Record and submit your Hirely video micro-interview.",
};

export default async function CandidateMicroInterviewPage({
  params,
}: {
  params: Promise<{ applicationId: string }>;
}) {
  const { applicationId } = await params;
  return <MicroInterviewStudio applicationId={applicationId} />;
}
