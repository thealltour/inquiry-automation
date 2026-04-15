import type { IncomingMessage, ServerResponse } from "node:http";
import type { InquiryStatus } from "@customer-inquiry-automation/types";
import type { ReplyJobStatus } from "@customer-inquiry-automation/types";
import { sendJson } from "../../app/http-util";
import type { RouteContext } from "../../app/route-types";
import { sendError } from "../../common/errors";
import type {
  DetectInquiryRequestDto,
  DetectInquiryResponseDto,
  GetInquiryDetailResponseDto,
  InquiryDetailBlockDto,
  InquiryListItemDto,
  ListInquiriesResponseDto,
} from "../../common/dto/inquiry.dto";
import type { ReplyDraftItemDto } from "../../common/dto/reply.dto";
import type { ReplyJobItemDto } from "../../common/dto/job.dto";
import {
  ValidationError,
  isInquiryStatus,
  isNonEmptyString,
  isUuid,
  optionalTrimmedString,
  parseOptionalIsoTimestamp,
  validateSiteTypeFormat,
} from "../../common/validators";
import { siteTypeExists } from "../agents/agents.repository";
import type { InquiryRow, ReplyDraftRow, ReplyJobRow } from "./inquiries.repository";
import * as repo from "./inquiries.repository";

function toIso(d: Date | null | undefined): string | null {
  if (d === null || d === undefined) return null;
  if (d instanceof Date && !Number.isNaN(d.getTime())) return d.toISOString();
  const t = new Date(String(d));
  return Number.isNaN(t.getTime()) ? null : t.toISOString();
}

function mapInquiryToListItem(row: InquiryRow): InquiryListItemDto {
  return {
    id: row.id,
    siteType: row.site_type,
    externalInquiryId: row.external_inquiry_id,
    customerName: row.customer_name,
    subject: row.subject,
    status: row.status as InquiryStatus,
    receivedAt: toIso(row.received_at),
    createdAt: toIso(row.created_at) ?? "",
    updatedAt: toIso(row.updated_at) ?? "",
  };
}

function mapInquiryToDetail(row: InquiryRow): InquiryDetailBlockDto {
  return {
    id: row.id,
    siteType: row.site_type,
    externalInquiryId: row.external_inquiry_id,
    customerName: row.customer_name,
    subject: row.subject,
    content: row.content,
    status: row.status as InquiryStatus,
    receivedAt: toIso(row.received_at),
    detectedAt: toIso(row.detected_at),
    createdAt: toIso(row.created_at) ?? "",
    updatedAt: toIso(row.updated_at) ?? "",
  };
}

function mapDraft(row: ReplyDraftRow): ReplyDraftItemDto {
  return {
    id: row.id,
    inquiryId: row.inquiry_id,
    siteType: row.site_type,
    replyText: row.reply_text,
    createdBy: row.created_by,
    createdAt: toIso(row.created_at) ?? "",
    updatedAt: toIso(row.updated_at) ?? "",
  };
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

function parseRawPayload(value: unknown): Record<string, unknown> | null {
  if (value === undefined || value === null) return null;
  if (typeof value !== "object" || Array.isArray(value)) {
    throw new ValidationError("rawPayload must be a JSON object when provided");
  }
  return value as Record<string, unknown>;
}

function parsePagination(searchParams: URLSearchParams): { page: number; pageSize: number } {
  const pageRaw = searchParams.get("page") ?? "1";
  const pageSizeRaw = searchParams.get("pageSize") ?? "20";
  const page = Number(pageRaw);
  const pageSize = Number(pageSizeRaw);
  if (!Number.isInteger(page) || page < 1) {
    throw new ValidationError("page must be an integer >= 1");
  }
  if (!Number.isInteger(pageSize) || pageSize < 1 || pageSize > 100) {
    throw new ValidationError("pageSize must be an integer between 1 and 100");
  }
  return { page, pageSize };
}

export async function detect(
  _req: IncomingMessage,
  res: ServerResponse,
  ctx: RouteContext
): Promise<void> {
  try {
    const body = ctx.body as DetectInquiryRequestDto | null;
    if (!body || typeof body !== "object") {
      sendError(res, 400, "validation_error", "JSON body is required");
      return;
    }

    const siteType =
      typeof body.siteType === "string" ? body.siteType.trim() : String(body.siteType ?? "").trim();
    const externalRaw = body.externalInquiryId;
    const externalInquiryId =
      typeof externalRaw === "string" ? externalRaw.trim() : String(externalRaw ?? "").trim();

    if (!isNonEmptyString(siteType)) {
      sendError(res, 400, "validation_error", "siteType is required");
      return;
    }
    if (!validateSiteTypeFormat(siteType)) {
      sendError(
        res,
        400,
        "validation_error",
        "siteType must match pattern: start with alphanumeric, max 128 chars, [a-zA-Z0-9._-]"
      );
      return;
    }
    if (!isNonEmptyString(externalInquiryId) || externalInquiryId.length > 512) {
      sendError(
        res,
        400,
        "validation_error",
        "externalInquiryId is required and must be at most 512 characters"
      );
      return;
    }

    let customerName: string | null;
    let subject: string | null;
    let content: string | null;
    let receivedAt: Date | null;
    let rawPayload: Record<string, unknown> | null;
    try {
      customerName = optionalTrimmedString(body.customerName, 4096, "customerName");
      subject = optionalTrimmedString(body.subject, 8192, "subject");
      content = optionalTrimmedString(body.content, 100_000, "content");
      receivedAt = parseOptionalIsoTimestamp(body.receivedAt, "receivedAt");
      rawPayload = parseRawPayload(body.rawPayload);
    } catch (e) {
      if (e instanceof ValidationError) {
        sendError(res, 400, "validation_error", e.message);
        return;
      }
      throw e;
    }

    const siteOk = await siteTypeExists(siteType);
    if (!siteOk) {
      sendError(
        res,
        400,
        "unknown_site",
        `siteType "${siteType}" is not registered in sites.`
      );
      return;
    }

    const result = await repo.detectInquiry({
      siteType,
      externalInquiryId,
      customerName,
      subject,
      content,
      receivedAt,
      rawPayload,
    });

    const payload: DetectInquiryResponseDto = {
      created: result.created,
      inquiryId: result.inquiryId,
      deduplicated: result.deduplicated,
    };
    sendJson(res, result.created ? 201 : 200, payload);
  } catch (e) {
    if (e instanceof ValidationError) {
      sendError(res, 400, "validation_error", e.message);
      return;
    }
    console.error("[inquiries.detect]", e);
    sendError(res, 500, "internal_error", "An unexpected error occurred");
  }
}

export async function list(
  _req: IncomingMessage,
  res: ServerResponse,
  ctx: RouteContext
): Promise<void> {
  try {
    let page: number;
    let pageSize: number;
    try {
      ({ page, pageSize } = parsePagination(ctx.searchParams));
    } catch (e) {
      if (e instanceof ValidationError) {
        sendError(res, 400, "validation_error", e.message);
        return;
      }
      throw e;
    }

    const siteTypeRaw = ctx.searchParams.get("siteType");
    const statusRaw = ctx.searchParams.get("status");

    let siteTypeFilter: string | undefined;
    if (siteTypeRaw !== null && siteTypeRaw !== "") {
      const st = siteTypeRaw.trim();
      if (!validateSiteTypeFormat(st)) {
        sendError(res, 400, "validation_error", "siteType query has invalid format");
        return;
      }
      siteTypeFilter = st;
    }

    let statusFilter: string | undefined;
    if (statusRaw !== null && statusRaw !== "") {
      const statusTrim = statusRaw.trim();
      if (!isInquiryStatus(statusTrim)) {
        sendError(
          res,
          400,
          "validation_error",
          "status must be a valid inquiry status"
        );
        return;
      }
      statusFilter = statusTrim;
    }

    const { items, total } = await repo.listInquiries({
      siteType: siteTypeFilter,
      status: statusFilter,
      page,
      pageSize,
    });

    const payload: ListInquiriesResponseDto = {
      items: items.map(mapInquiryToListItem),
      total,
      page,
      pageSize,
    };
    sendJson(res, 200, payload);
  } catch (e) {
    if (e instanceof ValidationError) {
      sendError(res, 400, "validation_error", e.message);
      return;
    }
    console.error("[inquiries.list]", e);
    sendError(res, 500, "internal_error", "An unexpected error occurred");
  }
}

export async function getById(
  _req: IncomingMessage,
  res: ServerResponse,
  ctx: RouteContext
): Promise<void> {
  try {
    const id = (ctx.params.inquiryId ?? "").trim();
    if (!isUuid(id)) {
      sendError(res, 400, "validation_error", "inquiry id must be a valid UUID");
      return;
    }

    const row = await repo.findInquiryById(id);
    if (!row) {
      sendError(res, 404, "not_found", `No inquiry found for id "${id}"`);
      return;
    }

    const [draftRow, jobRow] = await Promise.all([
      repo.findLatestDraftByInquiryId(id),
      repo.findLatestJobByInquiryId(id),
    ]);

    const payload: GetInquiryDetailResponseDto = {
      inquiry: mapInquiryToDetail(row),
      latestDraft: draftRow ? mapDraft(draftRow) : null,
      latestJob: jobRow ? mapJob(jobRow) : null,
    };
    sendJson(res, 200, payload);
  } catch (e) {
    if (e instanceof ValidationError) {
      sendError(res, 400, "validation_error", e.message);
      return;
    }
    console.error("[inquiries.getById]", e);
    sendError(res, 500, "internal_error", "An unexpected error occurred");
  }
}
