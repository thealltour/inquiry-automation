import { Page } from "@/shared/ui/Page";
import { InquiryListPage } from "@/features/inquiries/ui/InquiryListPage";

export default function InquiriesRoutePage() {
  return (
    <Page
      title="문의 목록"
      description="실제 운영용 문의 목록을 조회하고 개별 문의 상세 화면으로 이동합니다."
    >
      <InquiryListPage />
    </Page>
  );
}
