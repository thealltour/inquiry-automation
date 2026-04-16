import { JobStatusPage } from "@/features/jobs/ui/JobStatusPage";

export default async function JobRoutePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  return <JobStatusPage jobId={id} />;
}
