import type { Draft } from "@/entities/inquiry/model/draft";
import type { Job } from "@/entities/job/model/job";
import type { InquiryStatus, InquirySummary } from "@/entities/inquiry/model/inquiry-summary";

export type Inquiry = InquirySummary & {
  content: string | null;
  detectedAt: Date | null;
  channelName: string | null;
  orderNumber: string | null;
  assignedTo: string | null;
};

export type InquiryDetail = {
  inquiry: Inquiry;
  latestDraft: Draft | null;
  latestJob: Job | null;
};

export type NormalizedInquiryStatus = InquiryStatus;
