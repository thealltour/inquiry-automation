import type { IncomingMessage, ServerResponse } from "node:http";
import type { ReplyJobStatus } from "@customer-inquiry-automation/types";
import type { RouteContext } from "../../app/route-types";
import { sendJson } from "../../app/http-util";
import { sendError } from "../../common/errors";
import type {
  CreateReplyJobRequestDto,
  CreateReplyJobResponseDto,
  GetReplyJobResponseDto,
  JobAckResponseDto,
  JobExecutionFailRequestDto,
  JobExecutionSuccessRequestDto,
  JobStartRequestDto,
  PullReplyJobsResponseDto,
  ReplyJobItemDto,
} from "../../common/dto/job.dto";
import {
  isNonEmptyString,
  isUuid,
  parseOptionalIsoTimestamp,
  validateSiteTypeFormat,
  ValidationError,
} from "../../common/validators";
import type { ReplyJobRow } from "../inquiries/inquiries.repository";
import * as jobsRepo from "./jobs.repository";

const MAX_REPLY_TEXT = 100_000;
const MAX_REQUESTED_BY = 256;
const DEFAULT_JOBS_PULL_LIMIT = 20;
const MAX_JOBS_PULL_LIMIT = 100;
const MAX_JOB_ERROR_MESSAGE = 10_000;

function parseOptionalJsonObject(
  value: unknown,
  fieldName: string
): Record<string, unknown> | undefined {
  if (value === undefined) return undefined;
  if (value === null) return undefined;
  if (typeof value !== "object" || Array.isArray(value)) {
    throw new ValidationError(`${fieldName} must be a JSON object when provided`);
  }
  return value as Record<string, unknown>;
}

type JobMutationRepoResult = jobsRepo.StartJobResult | jobsRepo.FinishJobResult;

function respondJobMutation(res: ServerResponse, r: JobMutationRepoResult): boolean {
  if (r.outcome === "ok") return true;
  if (r.outcome === "not_found") {
    sendError(res, 404, "not_found", "No reply job found for the given id.");
    return false;
  }
  if (r.outcome === "forbidden_agent") {
    sendError(
      res,
      403,
      "forbidden_agent",
      "This job is assigned to a different agent; the provided agentId does not match target_agent_id."
    );
    return false;
  }
  sendError(
    res,
    409,
    "invalid_job_state",
    "The job is not in a state that allows this operation, or it has already finished."
  );
  return false;
}

function toIso(d: Date | null): string | null {
  if (d === null || d === undefined) return null;
  if (d instanceof Date && !Number.isNaN(d.getTime())) return d.toISOString();
  const t = new Date(String(d));
  return Number.isNaN(t.getTime()) ? null : t.toISOString();
}

function mapJob(row: ReplyJobRow): ReplyJobItemDto {
  return {
    id: row.id,
    inquiryId: row.inquiry_id,
    siteType: row.site_type,
    targetAgentId: row.target_agent_id,
    replyText: row.reply_text,
    status: row.status as ReplyJobStatus,
    queuedAt: toIso(row.queued_at) ?? "",
    startedAt: toIso(row.started_at),
    finishedAt: toIso(row.finished_at),
    retryCount: row.retry_count,
    errorMessage: row.error_message,
    createdAt: toIso(row.created_at) ?? "",
    updatedAt: toIso(row.updated_at) ?? "",
  };
}

export async function createSendJob(
  _req: IncomingMessage,
  res: ServerResponse,
  ctx: RouteContext
): Promise<void> {
  try {
    const inquiryId = (ctx.params.inquiryId ?? "").trim();
    if (!isUuid(inquiryId)) {
      sendError(res, 400, "validation_error", "inquiry id must be a valid UUID");
      return;
    }

    const body = ctx.body as CreateReplyJobRequestDto | null;
    if (!body || typeof body !== "object") {
      sendError(res, 400, "validation_error", "JSON body is required");
      return;
    }

    const replyText =
      typeof body.replyText === "string" ? body.replyText.trim() : String(body.replyText ?? "").trim();
    if (!isNonEmptyString(replyText) || replyText.length > MAX_REPLY_TEXT) {
      sendError(
        res,
        400,
        "validation_error",
        `replyText is required, non-empty, and at most ${MAX_REPLY_TEXT} characters`
      );
      return;
    }

    const requestedBy =
      typeof body.requestedBy === "string"
        ? body.requestedBy.trim()
        : String(body.requestedBy ?? "").trim();
    if (!isNonEmptyString(requestedBy) || requestedBy.length > MAX_REQUESTED_BY) {
      sendError(
        res,
        400,
        "validation_error",
        `requestedBy is required, non-empty, and at most ${MAX_REQUESTED_BY} characters`
      );
      return;
    }

    const result = await jobsRepo.runSendJobTransaction(inquiryId, replyText);
    if (result.outcome === "not_found") {
      sendError(res, 404, "not_found", `No inquiry found for id "${inquiryId}"`);
      return;
    }
    if (result.outcome === "no_agent") {
      sendError(
        res,
        409,
        "no_available_agent",
        "No online browser agent with a recent heartbeat is available for this inquiry's site_type."
      );
      return;
    }

    const payload: CreateReplyJobResponseDto = {
      job: mapJob(result.job),
      targetAgentId: result.targetAgentId,
    };
    sendJson(res, 201, payload);
  } catch (e) {
    console.error("[jobs.createSendJob]", e);
    sendError(res, 500, "internal_error", "An unexpected error occurred");
  }
}

export async function getJob(
  _req: IncomingMessage,
  res: ServerResponse,
  ctx: RouteContext
): Promise<void> {
  try {
    const id = (ctx.params.jobId ?? "").trim();
    if (!isUuid(id)) {
      sendError(res, 400, "validation_error", "job id must be a valid UUID");
      return;
    }

    const row = await jobsRepo.getJobById(id);
    if (!row) {
      sendError(res, 404, "not_found", `No reply job found for id "${id}"`);
      return;
    }

    const payload: GetReplyJobResponseDto = { job: mapJob(row) };
    sendJson(res, 200, payload);
  } catch (e) {
    console.error("[jobs.getJob]", e);
    sendError(res, 500, "internal_error", "An unexpected error occurred");
  }
}

export async function pullJobs(
  _req: IncomingMessage,
  res: ServerResponse,
  ctx: RouteContext
): Promise<void> {
  try {
    const agentId = (ctx.searchParams.get("agentId") ?? "").trim();
    if (!isNonEmptyString(agentId)) {
      sendError(res, 400, "validation_error", "agentId query parameter is required and must be non-empty");
      return;
    }

    const siteTypeRaw = ctx.searchParams.get("siteType");
    let siteType: string | null = null;
    if (siteTypeRaw !== null && siteTypeRaw.trim() !== "") {
      const st = siteTypeRaw.trim();
      if (!validateSiteTypeFormat(st)) {
        sendError(res, 400, "validation_error", "siteType must match the allowed site_type format");
        return;
      }
      siteType = st;
    }

    let limit = DEFAULT_JOBS_PULL_LIMIT;
    const limitRaw = ctx.searchParams.get("limit");
    if (limitRaw !== null && limitRaw.trim() !== "") {
      const n = Number.parseInt(limitRaw.trim(), 10);
      if (!Number.isInteger(n) || n < 1 || n > MAX_JOBS_PULL_LIMIT) {
        sendError(
          res,
          400,
          "validation_error",
          `limit must be an integer between 1 and ${MAX_JOBS_PULL_LIMIT} when provided`
        );
        return;
      }
      limit = n;
    }

    const rows = await jobsRepo.pullQueuedJobsForAgent({ agentId, siteType, limit });
    const payload: PullReplyJobsResponseDto = { items: rows.map(mapJob) };
    sendJson(res, 200, payload);
  } catch (e) {
    console.error("[jobs.pullJobs]", e);
    sendError(res, 500, "internal_error", "An unexpected error occurred");
  }
}

export async function startJob(
  _req: IncomingMessage,
  res: ServerResponse,
  ctx: RouteContext
): Promise<void> {
  try {
    const jobId = (ctx.params.jobId ?? "").trim();
    if (!isUuid(jobId)) {
      sendError(res, 400, "validation_error", "job id must be a valid UUID");
      return;
    }

    const body = ctx.body as JobStartRequestDto | null;
    if (!body || typeof body !== "object") {
      sendError(res, 400, "validation_error", "JSON body is required");
      return;
    }

    const agentId =
      typeof body.agentId === "string" ? body.agentId.trim() : String(body.agentId ?? "").trim();
    if (!isNonEmptyString(agentId)) {
      sendError(res, 400, "validation_error", "agentId is required and must be non-empty");
      return;
    }

    let startedAt: Date | null;
    try {
      startedAt = parseOptionalIsoTimestamp(body.startedAt, "startedAt");
    } catch (err) {
      if (err instanceof ValidationError) {
        sendError(res, 400, "validation_error", err.message);
        return;
      }
      throw err;
    }

    const result = await jobsRepo.startJobTransaction(jobId, agentId, startedAt);
    if (!respondJobMutation(res, result)) return;

    const payload: JobAckResponseDto = { ok: true };
    sendJson(res, 200, payload);
  } catch (e) {
    console.error("[jobs.startJob]", e);
    sendError(res, 500, "internal_error", "An unexpected error occurred");
  }
}

export async function successJob(
  _req: IncomingMessage,
  res: ServerResponse,
  ctx: RouteContext
): Promise<void> {
  try {
    const jobId = (ctx.params.jobId ?? "").trim();
    if (!isUuid(jobId)) {
      sendError(res, 400, "validation_error", "job id must be a valid UUID");
      return;
    }

    const body = ctx.body as JobExecutionSuccessRequestDto | null;
    if (!body || typeof body !== "object") {
      sendError(res, 400, "validation_error", "JSON body is required");
      return;
    }

    const agentId =
      typeof body.agentId === "string" ? body.agentId.trim() : String(body.agentId ?? "").trim();
    if (!isNonEmptyString(agentId)) {
      sendError(res, 400, "validation_error", "agentId is required and must be non-empty");
      return;
    }

    let finishedAt: Date | null;
    try {
      finishedAt = parseOptionalIsoTimestamp(body.finishedAt, "finishedAt");
      parseOptionalJsonObject(body.resultPayload, "resultPayload");
    } catch (err) {
      if (err instanceof ValidationError) {
        sendError(res, 400, "validation_error", err.message);
        return;
      }
      throw err;
    }

    const result = await jobsRepo.markJobSucceededTransaction(jobId, agentId, finishedAt);
    if (!respondJobMutation(res, result)) return;

    const payload: JobAckResponseDto = { ok: true };
    sendJson(res, 200, payload);
  } catch (e) {
    console.error("[jobs.successJob]", e);
    sendError(res, 500, "internal_error", "An unexpected error occurred");
  }
}

export async function failJob(
  _req: IncomingMessage,
  res: ServerResponse,
  ctx: RouteContext
): Promise<void> {
  try {
    const jobId = (ctx.params.jobId ?? "").trim();
    if (!isUuid(jobId)) {
      sendError(res, 400, "validation_error", "job id must be a valid UUID");
      return;
    }

    const body = ctx.body as JobExecutionFailRequestDto | null;
    if (!body || typeof body !== "object") {
      sendError(res, 400, "validation_error", "JSON body is required");
      return;
    }

    const agentId =
      typeof body.agentId === "string" ? body.agentId.trim() : String(body.agentId ?? "").trim();
    if (!isNonEmptyString(agentId)) {
      sendError(res, 400, "validation_error", "agentId is required and must be non-empty");
      return;
    }

    const errorMessage =
      typeof body.errorMessage === "string"
        ? body.errorMessage.trim()
        : String(body.errorMessage ?? "").trim();
    if (!isNonEmptyString(errorMessage) || errorMessage.length > MAX_JOB_ERROR_MESSAGE) {
      sendError(
        res,
        400,
        "validation_error",
        `errorMessage is required, non-empty, and at most ${MAX_JOB_ERROR_MESSAGE} characters`
      );
      return;
    }

    let finishedAt: Date | null;
    try {
      finishedAt = parseOptionalIsoTimestamp(body.finishedAt, "finishedAt");
      parseOptionalJsonObject(body.errorPayload, "errorPayload");
    } catch (err) {
      if (err instanceof ValidationError) {
        sendError(res, 400, "validation_error", err.message);
        return;
      }
      throw err;
    }

    const result = await jobsRepo.markJobFailedTransaction(jobId, agentId, finishedAt, errorMessage);
    if (!respondJobMutation(res, result)) return;

    const payload: JobAckResponseDto = { ok: true };
    sendJson(res, 200, payload);
  } catch (e) {
    console.error("[jobs.failJob]", e);
    sendError(res, 500, "internal_error", "An unexpected error occurred");
  }
}
