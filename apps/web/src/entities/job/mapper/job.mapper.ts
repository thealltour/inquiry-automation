import type { JobDto, JobResponseDto } from "@/entities/job/api/job.dto";
import type { Job, JobStatus } from "@/entities/job/model/job";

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

export function mapJobDtoToDomain(dto?: JobDto): Job | null {
  if (!dto?.id) {
    return null;
  }

  return {
    id: dto.id,
    inquiryId: dto?.inquiryId ?? "",
    siteType: dto?.siteType ?? "",
    targetAgentId: dto?.targetAgentId ?? "",
    replyText: dto?.replyText ?? "",
    status: normalizeJobStatus(dto?.status),
    queuedAt: parseDate(dto?.queuedAt),
    startedAt: parseDate(dto?.startedAt),
    finishedAt: parseDate(dto?.finishedAt),
    retryCount: dto?.retryCount ?? 0,
    errorMessage: normalizeText(dto?.errorMessage),
    message: normalizeText(dto?.message) ?? normalizeText(dto?.resultMessage),
    createdAt: parseDate(dto?.createdAt),
    updatedAt: parseDate(dto?.updatedAt),
  };
}

export function mapJobResponseDtoToDomain(dto: JobResponseDto) {
  return mapJobDtoToDomain(dto.job);
}
