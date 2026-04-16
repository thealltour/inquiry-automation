import { InquiryDetailPage } from "@/features/inquiry-detail/ui/InquiryDetailPage";

export default async function InquiryDetailRoutePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  return <InquiryDetailPage inquiryId={id} />;
}
