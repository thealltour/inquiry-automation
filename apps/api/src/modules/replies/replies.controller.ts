import type { IncomingMessage, ServerResponse } from "node:http";
import type { RouteContext } from "../../app/route-types";
import { sendJson } from "../../app/http-util";
import { sendError } from "../../common/errors";
import type {
  ListReplyDraftsResponseDto,
  ReplyDraftItemDto,
  SaveReplyDraftRequestDto,
  SaveReplyDraftResponseDto,
} from "../../common/dto/reply.dto";
import { isNonEmptyString, isUuid } from "../../common/validators";
import type { ReplyDraftRow } from "../inquiries/inquiries.repository";
import * as repo from "./replies.repository";

const MAX_REPLY_TEXT = 100_000;
const MAX_CREATED_BY = 256;

function toIso(d: Date): string {
  if (d instanceof Date && !Number.isNaN(d.getTime())) return d.toISOString();
  const t = new Date(String(d));
  return Number.isNaN(t.getTime()) ? "" : t.toISOString();
}

function mapDraft(row: ReplyDraftRow): ReplyDraftItemDto {
  return {
    id: row.id,
    inquiryId: row.inquiry_id,
    siteType: row.site_type,
    replyText: row.reply_text,
    createdBy: row.created_by,
    createdAt: toIso(row.created_at),
    updatedAt: toIso(row.updated_at),
  };
}

export async function saveDraft(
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

    const body = ctx.body as SaveReplyDraftRequestDto | null;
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

    const createdBy =
      typeof body.createdBy === "string" ? body.createdBy.trim() : String(body.createdBy ?? "").trim();
    if (!isNonEmptyString(createdBy) || createdBy.length > MAX_CREATED_BY) {
      sendError(
        res,
        400,
        "validation_error",
        `createdBy is required, non-empty, and at most ${MAX_CREATED_BY} characters`
      );
      return;
    }

    const row = await repo.createReplyDraft({
      inquiryId,
      replyText,
      createdBy,
    });
    if (!row) {
      sendError(res, 404, "not_found", `No inquiry found for id "${inquiryId}"`);
      return;
    }

    const payload: SaveReplyDraftResponseDto = {
      draft: mapDraft(row),
    };
    sendJson(res, 201, payload);
  } catch (e) {
    console.error("[replies.saveDraft]", e);
    sendError(res, 500, "internal_error", "An unexpected error occurred");
  }
}

export async function listDrafts(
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

    const parent = await repo.findInquiryForDraftWrite(inquiryId);
    if (!parent) {
      sendError(res, 404, "not_found", `No inquiry found for id "${inquiryId}"`);
      return;
    }

    const rows = await repo.listReplyDraftsByInquiryId(inquiryId);
    const payload: ListReplyDraftsResponseDto = {
      items: rows.map(mapDraft),
    };
    sendJson(res, 200, payload);
  } catch (e) {
    console.error("[replies.listDrafts]", e);
    sendError(res, 500, "internal_error", "An unexpected error occurred");
  }
}
