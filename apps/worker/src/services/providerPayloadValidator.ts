import { ProviderErrorCodes } from "../bridges/providerErrorCodes";
import { ProviderActionTypes, ProviderPageRoles } from "../types/providerActionTypes";
import type { ProviderPayloadValidationResult } from "../types/jobTypes";

const VALID_ACTIONS = new Set<string>(Object.values(ProviderActionTypes));

const VALID_PAGE_ROLES = new Set<string>([
  ProviderPageRoles.REQUEST_PAGE,
  ProviderPageRoles.CONFIRM_PAGE,
  ProviderPageRoles.KEEPALIVE_PAGE,
]);

function isNonEmptyString(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item) => isNonEmptyString(item));
}

function validateMetadata(metadata: unknown): ProviderPayloadValidationResult {
  if (metadata === undefined) {
    return { ok: true };
  }

  if (!metadata || typeof metadata !== "object" || Array.isArray(metadata)) {
    return {
      ok: false,
      error: "payload.metadata must be an object",
      errorCode: ProviderErrorCodes.INVALID_FIELD_TYPE,
      field: "metadata",
    };
  }

  return { ok: true };
}

function requireNonEmptyStringField(
  payload: Record<string, unknown>,
  field: string
): ProviderPayloadValidationResult {
  if (!isNonEmptyString(payload[field])) {
    return {
      ok: false,
      error: `payload.${field} is required`,
      errorCode: ProviderErrorCodes.MISSING_REQUIRED_FIELD,
      field,
    };
  }

  return { ok: true };
}

function requireStringArrayField(
  payload: Record<string, unknown>,
  field: string
): ProviderPayloadValidationResult {
  if (!Array.isArray(payload[field])) {
    return {
      ok: false,
      error: `payload.${field} must be an array`,
      errorCode: ProviderErrorCodes.INVALID_FIELD_TYPE,
      field,
    };
  }

  if (!isStringArray(payload[field])) {
    return {
      ok: false,
      error: `payload.${field} must contain non-empty strings only`,
      errorCode: ProviderErrorCodes.INVALID_FIELD_TYPE,
      field,
    };
  }

  if ((payload[field] as unknown[]).length === 0) {
    return {
      ok: false,
      error: `payload.${field} must not be empty`,
      errorCode: ProviderErrorCodes.EMPTY_TARGET_IDS,
      field,
    };
  }

  return { ok: true };
}

function validateActionAndPageRole(action: string, pageRole: string): ProviderPayloadValidationResult {
  switch (action) {
    case ProviderActionTypes.REQUEST_SCAN_PENDING:
    case ProviderActionTypes.REQUEST_OPEN_TARGET:
    case ProviderActionTypes.REQUEST_SUBMIT_APPROVAL:
      if (pageRole !== ProviderPageRoles.REQUEST_PAGE) {
        return {
          ok: false,
          error: `action ${action} requires ${ProviderPageRoles.REQUEST_PAGE}`,
          errorCode: ProviderErrorCodes.PAGE_CONTEXT_MISMATCH,
          field: "pageRole",
        };
      }
      return { ok: true };

    case ProviderActionTypes.CONFIRM_SCAN_PENDING:
    case ProviderActionTypes.CONFIRM_OPEN_TARGET:
    case ProviderActionTypes.CONFIRM_FINALIZE_PAYMENT:
      if (pageRole !== ProviderPageRoles.CONFIRM_PAGE) {
        return {
          ok: false,
          error: `action ${action} requires ${ProviderPageRoles.CONFIRM_PAGE}`,
          errorCode: ProviderErrorCodes.PAGE_CONTEXT_MISMATCH,
          field: "pageRole",
        };
      }
      return { ok: true };

    case ProviderActionTypes.SESSION_REFRESH:
    case ProviderActionTypes.SESSION_KEEPALIVE:
      if (pageRole !== ProviderPageRoles.KEEPALIVE_PAGE) {
        return {
          ok: false,
          error: `action ${action} requires ${ProviderPageRoles.KEEPALIVE_PAGE}`,
          errorCode: ProviderErrorCodes.PAGE_CONTEXT_MISMATCH,
          field: "pageRole",
        };
      }
      return { ok: true };

    default:
      return {
        ok: false,
        error: `Unsupported action: ${action}`,
        errorCode: ProviderErrorCodes.INVALID_ACTION,
        field: "action",
      };
  }
}

/**
 * provider 호출 전 execution payload 검증 — action·pageRole·필수 필드·metadata 형식.
 */
export function validateProviderPayload(payload: unknown): ProviderPayloadValidationResult {
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    return {
      ok: false,
      error: "payload is required",
      errorCode: ProviderErrorCodes.INVALID_PAYLOAD,
    };
  }

  const p = payload as Record<string, unknown>;

  if (!isNonEmptyString(p.action)) {
    return {
      ok: false,
      error: "payload.action is required",
      errorCode: ProviderErrorCodes.MISSING_REQUIRED_FIELD,
      field: "action",
    };
  }

  const actionTrim = String(p.action).trim();
  if (!VALID_ACTIONS.has(actionTrim)) {
    return {
      ok: false,
      error: `Unsupported action: ${actionTrim}`,
      errorCode: ProviderErrorCodes.INVALID_ACTION,
      field: "action",
    };
  }

  const isHealthcheck = actionTrim === ProviderActionTypes.HEALTHCHECK;

  if (!isHealthcheck) {
    if (!isNonEmptyString(p.pageRole)) {
      return {
        ok: false,
        error: "payload.pageRole is required",
        errorCode: ProviderErrorCodes.MISSING_REQUIRED_FIELD,
        field: "pageRole",
      };
    }

    const pageRoleTrim = String(p.pageRole).trim();
    if (!VALID_PAGE_ROLES.has(pageRoleTrim)) {
      return {
        ok: false,
        error: `Invalid payload.pageRole: ${String(p.pageRole)}`,
        errorCode: ProviderErrorCodes.INVALID_PAGE_ROLE,
        field: "pageRole",
      };
    }

    const actionRoleValidation = validateActionAndPageRole(actionTrim, pageRoleTrim);
    if (!actionRoleValidation.ok) return actionRoleValidation;
  } else if (isNonEmptyString(p.pageRole)) {
    const pageRoleTrim = String(p.pageRole).trim();
    if (!VALID_PAGE_ROLES.has(pageRoleTrim)) {
      return {
        ok: false,
        error: `Invalid payload.pageRole: ${String(p.pageRole)}`,
        errorCode: ProviderErrorCodes.INVALID_PAGE_ROLE,
        field: "pageRole",
      };
    }
    if (pageRoleTrim !== ProviderPageRoles.KEEPALIVE_PAGE) {
      return {
        ok: false,
        error: `action ${ProviderActionTypes.HEALTHCHECK} expects pageRole ${ProviderPageRoles.KEEPALIVE_PAGE} when provided`,
        errorCode: ProviderErrorCodes.PAGE_CONTEXT_MISMATCH,
        field: "pageRole",
      };
    }
  }

  const metadataValidation = validateMetadata(p.metadata);
  if (!metadataValidation.ok) return metadataValidation;

  switch (actionTrim) {
    case ProviderActionTypes.REQUEST_SCAN_PENDING:
    case ProviderActionTypes.CONFIRM_SCAN_PENDING:
    case ProviderActionTypes.SESSION_REFRESH:
    case ProviderActionTypes.SESSION_KEEPALIVE:
    case ProviderActionTypes.HEALTHCHECK:
      return { ok: true };

    case ProviderActionTypes.REQUEST_OPEN_TARGET:
    case ProviderActionTypes.CONFIRM_OPEN_TARGET: {
      const targetValidation = requireNonEmptyStringField(p, "targetId");
      if (!targetValidation.ok) return targetValidation;
      return { ok: true };
    }

    case ProviderActionTypes.REQUEST_SUBMIT_APPROVAL:
    case ProviderActionTypes.CONFIRM_FINALIZE_PAYMENT: {
      if (isNonEmptyString(p.targetId)) {
        return { ok: true };
      }
      if (p.targetIds === undefined) {
        return {
          ok: false,
          error: "payload.targetId or non-empty payload.targetIds is required",
          errorCode: ProviderErrorCodes.MISSING_REQUIRED_FIELD,
          field: "targetIds",
        };
      }
      return requireStringArrayField(p, "targetIds");
    }

    default:
      return {
        ok: false,
        error: `Unsupported action: ${actionTrim}`,
        errorCode: ProviderErrorCodes.INVALID_ACTION,
        field: "action",
      };
  }
}
