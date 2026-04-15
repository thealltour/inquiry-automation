import type { InquiryStatus } from "@customer-inquiry-automation/types";
import type { PaginatedResponseDto } from "./common.dto";
import type { ReplyDraftItemDto } from "./reply.dto";
import type { ReplyJobItemDto } from "./job.dto";

/** POST /inquiries/detect */
export interface DetectInquiryRequestDto {
  siteType: string;
  externalInquiryId: string;
  customerName?: string;
  subject?: string;
  content?: string;
  receivedAt?: string;
  rawPayload?: Record<string, unknown>;
}

export interface DetectInquiryResponseDto {
  created: boolean;
  inquiryId: string;
  deduplicated: boolean;
}

/** GET /inquiries — query */
export interface ListInquiriesQueryDto {
  siteType?: string;
  status?: InquiryStatus;
  page?: number;
  pageSize?: number;
}

export interface InquiryListItemDto {
  id: string;
  siteType: string;
  externalInquiryId: string;
  customerName: string | null;
  subject: string | null;
  status: InquiryStatus;
  receivedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export type ListInquiriesResponseDto = PaginatedResponseDto<InquiryListItemDto>;

/** GET /inquiries/:id */
export interface InquiryDetailBlockDto {
  id: string;
  siteType: string;
  externalInquiryId: string;
  customerName: string | null;
  subject: string | null;
  content: string | null;
  status: InquiryStatus;
  receivedAt: string | null;
  detectedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface GetInquiryDetailResponseDto {
  inquiry: InquiryDetailBlockDto;
  latestDraft: ReplyDraftItemDto | null;
  latestJob: ReplyJobItemDto | null;
}
