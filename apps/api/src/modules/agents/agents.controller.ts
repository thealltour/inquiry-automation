import type { IncomingMessage, ServerResponse } from "node:http";
import type { AgentStatus } from "@customer-inquiry-automation/types";
import { sendJson } from "../../app/http-util";
import type { RouteContext } from "../../app/route-types";
import { sendError } from "../../common/errors";
import type {
  AgentInfoDto,
  HeartbeatRequestDto,
  HeartbeatResponseDto,
  RegisterAgentRequestDto,
  RegisterAgentResponseDto,
} from "../../common/dto/agent.dto";
import {
  ValidationError,
  isAgentStatus,
  isNonEmptyString,
  optionalTrimmedString,
  parseOptionalIsoTimestamp,
  validateSiteTypeFormat,
} from "../../common/validators";
import * as repo from "./agents.repository";

const DEFAULT_POLLING = {
  heartbeatIntervalMs: 30_000,
  jobPullIntervalMs: 5_000,
  jobPullLimit: 5,
} as const;

function rowToAgentDto(row: repo.BrowserAgentRow): AgentInfoDto {
  return {
    agentId: row.agent_id,
    siteType: row.site_type,
    profileName: row.profile_name,
    status: row.status as AgentStatus,
    extensionVersion: row.extension_version,
    appVersion: row.app_version,
  };
}

export async function register(
  _req: IncomingMessage,
  res: ServerResponse,
  ctx: RouteContext
): Promise<void> {
  try {
    const body = ctx.body as RegisterAgentRequestDto | null;
    if (!body || typeof body !== "object") {
      sendError(res, 400, "validation_error", "JSON body is required");
      return;
    }

    const agentIdRaw = body.agentId;
    const siteTypeRaw = body.siteType;
    const agentId =
      typeof agentIdRaw === "string" ? agentIdRaw.trim() : String(agentIdRaw ?? "").trim();
    const siteType =
      typeof siteTypeRaw === "string" ? siteTypeRaw.trim() : String(siteTypeRaw ?? "").trim();

    if (!isNonEmptyString(agentId) || agentId.length > 256) {
      sendError(
        res,
        400,
        "validation_error",
        "agentId is required and must be a non-empty string at most 256 characters"
      );
      return;
    }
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

    let profileName: string | null;
    let extensionVersion: string | null;
    let appVersion: string | null;
    try {
      profileName = optionalTrimmedString(body.profileName, 2048, "profileName");
      extensionVersion = optionalTrimmedString(body.extensionVersion, 64, "extensionVersion");
      appVersion = optionalTrimmedString(body.appVersion, 64, "appVersion");
    } catch (e) {
      if (e instanceof ValidationError) {
        sendError(res, 400, "validation_error", e.message);
        return;
      }
      throw e;
    }

    const siteOk = await repo.siteTypeExists(siteType);
    if (!siteOk) {
      sendError(
        res,
        400,
        "unknown_site",
        `siteType "${siteType}" is not registered in sites. Seed sites before registering agents.`
      );
      return;
    }

    const row = await repo.registerAgent({
      agentId,
      siteType,
      profileName,
      extensionVersion,
      appVersion,
    });

    const payload: RegisterAgentResponseDto = {
      ok: true,
      agent: rowToAgentDto(row),
      polling: { ...DEFAULT_POLLING },
    };
    sendJson(res, 200, payload);
  } catch (e) {
    if (e instanceof ValidationError) {
      sendError(res, 400, "validation_error", e.message);
      return;
    }
    console.error("[agents.register]", e);
    sendError(res, 500, "internal_error", "An unexpected error occurred");
  }
}

export async function heartbeat(
  _req: IncomingMessage,
  res: ServerResponse,
  ctx: RouteContext
): Promise<void> {
  try {
    const body = ctx.body as HeartbeatRequestDto | null;
    if (!body || typeof body !== "object") {
      sendError(res, 400, "validation_error", "JSON body is required");
      return;
    }

    const agentId =
      typeof body.agentId === "string" ? body.agentId.trim() : String(body.agentId ?? "").trim();
    if (!isNonEmptyString(agentId) || agentId.length > 256) {
      sendError(res, 400, "validation_error", "agentId is required and must be at most 256 characters");
      return;
    }

    const statusRaw = body.status;
    const statusStr = typeof statusRaw === "string" ? statusRaw.trim() : "";
    if (!isAgentStatus(statusStr)) {
      sendError(
        res,
        400,
        "validation_error",
        `status must be one of: online, offline, busy, error`
      );
      return;
    }

    let lastSeenAt: Date | null;
    try {
      lastSeenAt = parseOptionalIsoTimestamp(body.lastSeenAt, "lastSeenAt");
    } catch (e) {
      if (e instanceof ValidationError) {
        sendError(res, 400, "validation_error", e.message);
        return;
      }
      throw e;
    }

    const existing = await repo.findByAgentId(agentId);
    if (!existing) {
      sendError(res, 404, "not_found", `No browser agent registered for agentId "${agentId}"`);
      return;
    }

    const row = await repo.updateHeartbeat({
      agentId,
      status: statusStr,
      lastSeenAt,
    });
    if (!row) {
      sendError(res, 404, "not_found", `No browser agent registered for agentId "${agentId}"`);
      return;
    }

    const payload: HeartbeatResponseDto = {
      ok: true,
      serverTime: new Date().toISOString(),
    };
    sendJson(res, 200, payload);
  } catch (e) {
    if (e instanceof ValidationError) {
      sendError(res, 400, "validation_error", e.message);
      return;
    }
    console.error("[agents.heartbeat]", e);
    sendError(res, 500, "internal_error", "An unexpected error occurred");
  }
}
