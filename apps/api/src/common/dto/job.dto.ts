import type { ReplyJobStatus } from "@customer-inquiry-automation/types";

/** POST /inquiries/:id/send */
export interface CreateReplyJobRequestDto {
  replyText: string;
  /** 요청 주체(앱 사용자 등) — 검증만 수행, `reply_jobs` 스키마에는 없음 */
  requestedBy: string;
}

export interface ReplyJobItemDto {
  id: string;
  inquiryId: string;
  siteType: string;
  targetAgentId: string;
  replyText: string;
  status: ReplyJobStatus;
  queuedAt: string;
  startedAt: string | null;
  finishedAt: string | null;
  retryCount: number;
  errorMessage: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CreateReplyJobResponseDto {
  job: ReplyJobItemDto;
  targetAgentId: string;
}

/** GET /jobs/:id */
export interface GetReplyJobResponseDto {
  job: ReplyJobItemDto;
}

/** GET /jobs/pull — query */
export interface PullReplyJobsQueryDto {
  agentId: string;
  siteType?: string;
  limit?: number;
}

export interface PullReplyJobsResponseDto {
  items: ReplyJobItemDto[];
}

/** POST /jobs/:id/start */
export interface JobStartRequestDto {
  agentId: string;
  startedAt?: string;
}

export interface JobAckResponseDto {
  ok: true;
}

/** POST /jobs/:id/success */
export interface JobExecutionSuccessRequestDto {
  agentId: string;
  finishedAt?: string;
  resultPayload?: Record<string, unknown>;
}

/** POST /jobs/:id/fail */
export interface JobExecutionFailRequestDto {
  agentId: string;
  finishedAt?: string;
  errorMessage: string;
  errorPayload?: Record<string, unknown>;
}
