import { DraftListPage } from "@/features/drafts/ui/DraftListPage";

export default async function InquiryDraftsRoutePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  return <DraftListPage inquiryId={id} />;
}
