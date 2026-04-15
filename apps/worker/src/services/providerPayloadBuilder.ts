import type { ProviderExecutionCommand, ProviderActionType, ProviderPageRole } from "../types/providerActionTypes";
import { ProviderActionTypes, ProviderPageRoles } from "../types/providerActionTypes";
import { validateProviderPayload } from "./providerPayloadValidator";

function isNonEmptyString(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

/**
 * 검증 통과 후 execution payload → `ProviderExecutionCommand` 정규화.
 * 검증은 `validateProviderPayload` 에 위임.
 */
export function buildProviderExecutionCommand(
  payload: unknown
):
  | { ok: true; command: ProviderExecutionCommand }
  | { ok: false; error: string; errorCode: string; field?: string } {
  const validation = validateProviderPayload(payload);
  if (!validation.ok) {
    return validation;
  }

  const raw = payload as Record<string, unknown>;
  const action = String(raw.action).trim() as ProviderActionType;

  const isHealthcheck = action === ProviderActionTypes.HEALTHCHECK;
  const pageRole: ProviderPageRole = isHealthcheck
    ? isNonEmptyString(raw.pageRole)
      ? (String(raw.pageRole).trim() as ProviderPageRole)
      : ProviderPageRoles.KEEPALIVE_PAGE
    : (String(raw.pageRole).trim() as ProviderPageRole);

  const command: ProviderExecutionCommand = {
    action,
    pageRole,
    merchantId: isNonEmptyString(raw.merchantId) ? String(raw.merchantId).trim() : undefined,
    shopId: isNonEmptyString(raw.shopId) ? String(raw.shopId).trim() : undefined,
    targetId: isNonEmptyString(raw.targetId) ? String(raw.targetId).trim() : undefined,
    targetIds: Array.isArray(raw.targetIds)
      ? raw.targetIds.filter((item: unknown) => isNonEmptyString(item)).map((s) => String(s).trim())
      : undefined,
    metadata:
      raw.metadata && typeof raw.metadata === "object" && !Array.isArray(raw.metadata)
        ? (raw.metadata as Record<string, unknown>)
        : undefined,
  };

  return { ok: true, command };
}
