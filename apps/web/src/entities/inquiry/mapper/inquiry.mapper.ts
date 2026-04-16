import type {
  CreateDraftResponseDto,
  DraftListResponseDto,
  InquiryDetailBlockDto,
  InquiryDetailResponseDto,
  InquirySummaryDto,
  ReplyDraftDto,
  ReplyJobDto,
} from "@/entities/inquiry/api/inquiry.dto";
import type { Draft } from "@/entities/inquiry/model/draft";
import type { Inquiry, InquiryDetail } from "@/entities/inquiry/model/inquiry";
import type { InquiryStatus, InquirySummary } from "@/entities/inquiry/model/inquiry-summary";
import type { SendInquiryResponseDto } from "@/entities/inquiry/api/inquiry.dto";
import type { Job } from "@/entities/job/model/job";
import type { JobStatus } from "@/entities/job/model/job";

function normalizeText(value?: string | null) {
  const normalized = value?.trim() ?? "";
  return normalized === "" ? null : normalized;
}

function parseDate(value?: string | null) {
  if (!value) {
    return null;
  }

  const parsedDate = new Date(value);
  return Number.isNaN(parsedDate.getTime()) ? null : parsedDate;
}

export function normalizeInquiryStatus(value?: string): InquiryStatus {
  switch (value) {
    case "pending":
    case "detected":
    case "notified":
    case "opened":
      return "pending";
    case "processing":
    case "draft_saved":
    case "queued":
    case "sending":
      return "processing";
    case "done":
    case "sent":
      return "done";
    case "failed":
      return "failed";
    default:
      return "unknown";
  }
}

export function normalizeJobStatus(value?: string): JobStatus {
  switch (value) {
    case "queued":
      return "queued";
    case "picked":
    case "executing":
    case "confirming":
    case "sending":
      return "processing";
    case "succeeded":
    case "sent":
      return "completed";
    case "failed":
      return "failed";
    default:
      return "unknown";
  }
}

export function mapInquirySummaryDtoToDomain(dto: InquirySummaryDto): InquirySummary {
  const id = dto.id ?? "";
  const customerName = normalizeText(dto.customerName);
  const subject = normalizeText(dto.subject);
  const externalInquiryId = dto.externalInquiryId ?? "";
  const title =
    subject ||
    customerName ||
    externalInquiryId ||
    (id ? `문의 ${id}` : "제목 없는 문의");
  const summaryParts = [customerName, externalInquiryId || null, dto.siteType ?? null].filter(
    (value): value is string => Boolean(value && value.trim() !== "")
  );

  return {
    id,
    siteType: dto.siteType ?? "",
    externalInquiryId,
    customerName,
    subject,
    status: normalizeInquiryStatus(dto.status),
    receivedAt: parseDate(dto.receivedAt),
    createdAt: parseDate(dto.createdAt),
    updatedAt: parseDate(dto.updatedAt),
    title,
    summaryText: summaryParts.length > 0 ? summaryParts.join(" · ") : null,
    hasLatestDraft: Boolean(dto.latestDraft),
    latestJobStatus: dto.latestJob?.status ? normalizeJobStatus(dto.latestJob.status) : null,
  };
}

export function mapDraftDtoToDomain(dto: ReplyDraftDto): Draft {
  const replyText =
    normalizeText(dto.replyText) ??
    normalizeText(dto.content) ??
    normalizeText(dto.body) ??
    normalizeText(dto.text) ??
    normalizeText(dto.message) ??
    "";

  return {
    id: dto.id ?? "",
    inquiryId: dto.inquiryId ?? "",
    siteType: dto.siteType ?? "",
    replyText,
    createdBy:
      normalizeText(dto.createdBy) ??
      normalizeText(dto.author) ??
      normalizeText(dto.operatorId),
    createdAt: parseDate(dto.createdAt),
    updatedAt: parseDate(dto.updatedAt),
    previewText: replyText.length <= 140 ? replyText : `${replyText.slice(0, 140)}...`,
  };
}

export function mapJobDtoToDomain(dto: ReplyJobDto): Job {
  return {
    id: dto.id ?? "",
    inquiryId: dto.inquiryId ?? "",
    siteType: dto.siteType ?? "",
    targetAgentId: dto.targetAgentId ?? "",
    replyText: dto.replyText ?? "",
    status: normalizeJobStatus(dto.status),
    queuedAt: parseDate(dto.queuedAt),
    startedAt: parseDate(dto.startedAt),
    finishedAt: parseDate(dto.finishedAt),
    retryCount: dto.retryCount ?? 0,
    errorMessage: normalizeText(dto.errorMessage),
    message: null,
    createdAt: parseDate(dto.createdAt),
    updatedAt: parseDate(dto.updatedAt),
  };
}

function mapInquiryDetailBlockDtoToDomain(dto?: InquiryDetailBlockDto): Inquiry {
  const summary = mapInquirySummaryDtoToDomain({
    id: dto?.id,
    siteType: dto?.siteType,
    externalInquiryId: dto?.externalInquiryId,
    customerName: dto?.customerName,
    subject: dto?.subject,
    status: dto?.status,
    receivedAt: dto?.receivedAt,
    createdAt: dto?.createdAt,
    updatedAt: dto?.updatedAt,
  });

  return {
    ...summary,
    content: normalizeText(dto?.content),
    detectedAt: parseDate(dto?.detectedAt),
    channelName: normalizeText(dto?.channelName),
    orderNumber: normalizeText(dto?.orderNumber),
    assignedTo: normalizeText(dto?.assignedTo),
  };
}

export function mapInquiryDetailDtoToDomain(dto: InquiryDetailResponseDto): InquiryDetail | null {
  if (!dto.inquiry?.id) {
    return null;
  }

  const latestJob = dto.latestJob ? mapJobDtoToDomain(dto.latestJob) : null;

  return {
    inquiry: mapInquiryDetailBlockDtoToDomain(dto.inquiry),
    latestDraft: dto.latestDraft ? mapDraftDtoToDomain(dto.latestDraft) : null,
    latestJob,
  };
}

export function mapDraftListDtoToDomain(dto: DraftListResponseDto) {
  return (dto.items ?? []).map(mapDraftDtoToDomain);
}

export function mapCreateDraftResponseDtoToDomain(dto: CreateDraftResponseDto) {
  const draft = dto.draft ?? dto.item ?? dto.data;
  return draft ? mapDraftDtoToDomain(draft) : null;
}

export function mapSendInquiryResponseDtoToDomain(dto: SendInquiryResponseDto) {
  const job = dto.job ?? dto.data?.job;
  const mappedJob = job ? mapJobDtoToDomain(job) : null;
  const jobId = mappedJob?.id || dto.jobId || dto.data?.jobId || job?.id || null;

  return {
    job: mappedJob,
    jobId,
    targetAgentId: dto.targetAgentId ?? null,
  };
}
