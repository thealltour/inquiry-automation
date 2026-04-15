import type { SiteType } from "./site";

/**
 * `inquiries.status` — detected → … → sent | failed 흐름.
 * DB는 varchar; 값 추가 시 스키마 주석·문서와 동기화.
 */
export type InquiryStatus =
  | "detected"
  | "notified"
  | "opened"
  | "draft_saved"
  | "queued"
  | "sending"
  | "sent"
  | "failed";

/** 수신 문의 (`inquiries`) */
export interface Inquiry {
  id: string;
  site_type: SiteType;
  external_inquiry_id: string;
  customer_name: string | null;
  subject: string | null;
  content: string | null;
  status: InquiryStatus;
  received_at: string | null;
  detected_at: string | null;
  raw_payload: Record<string, unknown> | null;
  created_at: string;
  updated_at: string;
}
