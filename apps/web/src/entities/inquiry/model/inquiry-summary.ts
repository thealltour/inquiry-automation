export type InquiryStatus = "pending" | "processing" | "done" | "failed" | "unknown";

export type InquiryStatusTone = "neutral" | "success" | "warning" | "danger" | "info";

export type InquirySummary = {
  id: string;
  siteType: string;
  externalInquiryId: string;
  customerName: string | null;
  subject: string | null;
  status: InquiryStatus;
  receivedAt: Date | null;
  createdAt: Date | null;
  updatedAt: Date | null;
  title: string;
  summaryText: string | null;
  hasLatestDraft: boolean;
  latestJobStatus: string | null;
};

export function getInquiryStatusLabel(status: InquiryStatus) {
  switch (status) {
    case "pending":
      return "대기";
    case "processing":
      return "처리 중";
    case "done":
      return "완료";
    case "failed":
      return "실패";
    default:
      return "알 수 없음";
  }
}

export function getInquiryStatusTone(status: InquiryStatus): InquiryStatusTone {
  switch (status) {
    case "pending":
      return "warning";
    case "processing":
      return "info";
    case "done":
      return "success";
    case "failed":
      return "danger";
    default:
      return "neutral";
  }
}
