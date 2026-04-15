import type { ClassifiedExecutionError } from "../types/jobTypes";

const RETRYABLE_CODES = new Set([
  "NETWORK_ERROR",
  "TIMEOUT",
  "PROVIDER_BUSY",
  "SESSION_TEMPORARY",
  "RATE_LIMITED",
  "EXTENSION_UNAVAILABLE",
  "TAB_NOT_FOUND",
  "TAB_NOT_READY",
  "TAB_STALE",
  "TAB_URL_CHANGED",
  "CONTENT_RESPONSE_TIMEOUT",
  "HTTP_429",
  "HTTP_500",
  "HTTP_502",
  "HTTP_503",
  "HTTP_504",
]);

const NON_RETRYABLE_CODES = new Set([
  "VALIDATION_ERROR",
  "INVALID_PAYLOAD",
  "INVALID_PROVIDER_RESPONSE",
  "INVALID_ACTION",
  "INVALID_PAGE_ROLE",
  "PAGE_CONTEXT_MISMATCH",
  "MISSING_REQUIRED_FIELD",
  "INVALID_FIELD_TYPE",
  "EMPTY_TARGET_IDS",
  "CONFIG_ERROR",
  "UNSUPPORTED_BRIDGE",
  "UNSUPPORTED_ACTION",
  "FLOW_EXECUTION_FAILED",
  "RUNTIME_STOPPED",
  "TARGET_NOT_FOUND",
  "ROW_MATCH_WEAK",
  "LOGIN_REQUIRED",
  "SESSION_EXPIRED",
  "ELEMENT_DISABLED",
  "INVALID_ELEMENT",
  "SELECTOR_NOT_FOUND",
  "PERMISSION_DENIED",
  "BAD_REQUEST",
  "HTTP_400",
  "HTTP_401",
  "HTTP_403",
  "HTTP_404",
  "HTTP_409",
  "HTTP_422",
  "MULTIPLE_MATCHING_TABS",
]);

function normalizeMessage(input: unknown): string {
  if (input instanceof Error) return input.message;
  if (typeof input === "string") return input;
  if (input && typeof input === "object" && "message" in input) {
    const value = (input as { message?: unknown }).message;
    return typeof value === "string" ? value : "Unknown error";
  }
  return "Unknown error";
}

function normalizeCode(input: unknown): string {
  if (input && typeof input === "object" && "code" in input) {
    const value = (input as { code?: unknown }).code;
    if (typeof value === "string" && value.trim()) return value.trim();
  }
  return "UNKNOWN_ERROR";
}

export function classifyBridgeFailure(params: {
  error?: string;
  errorCode?: string;
  shouldStop?: boolean;
}): ClassifiedExecutionError {
  if (params.shouldStop) {
    return {
      policy: "STOPPED",
      code: params.errorCode ?? "STOPPED",
      message: params.error ?? "Execution stopped",
      retryable: false,
      raw: params,
    };
  }

  const code = params.errorCode ?? "UNKNOWN_ERROR";
  const message = params.error ?? "Unknown bridge failure";

  if (RETRYABLE_CODES.has(code)) {
    return {
      policy: "RETRYABLE",
      code,
      message,
      retryable: true,
      raw: params,
    };
  }

  if (NON_RETRYABLE_CODES.has(code)) {
    return {
      policy: "NON_RETRYABLE",
      code,
      message,
      retryable: false,
      raw: params,
    };
  }

  return {
    policy: "UNKNOWN",
    code,
    message,
    retryable: true,
    raw: params,
  };
}

export function classifyThrownError(error: unknown): ClassifiedExecutionError {
  const code = normalizeCode(error);
  const message = normalizeMessage(error);

  if (RETRYABLE_CODES.has(code)) {
    return {
      policy: "RETRYABLE",
      code,
      message,
      retryable: true,
      raw: error,
    };
  }

  if (NON_RETRYABLE_CODES.has(code)) {
    return {
      policy: "NON_RETRYABLE",
      code,
      message,
      retryable: false,
      raw: error,
    };
  }

  const lowered = message.toLowerCase();

  if (
    lowered.includes("timeout") ||
    lowered.includes("network") ||
    lowered.includes("temporar") ||
    lowered.includes("busy") ||
    lowered.includes("rate limit")
  ) {
    return {
      policy: "RETRYABLE",
      code,
      message,
      retryable: true,
      raw: error,
    };
  }

  if (
    lowered.includes("invalid provider response") ||
    lowered.includes("provider response must be an object") ||
    lowered.includes("provider response missing boolean success")
  ) {
    return {
      policy: "NON_RETRYABLE",
      code: "INVALID_PROVIDER_RESPONSE",
      message,
      retryable: false,
      raw: error,
    };
  }

  if (
    lowered.includes("validation") ||
    lowered.includes("invalid payload") ||
    lowered.includes("unsupported") ||
    lowered.includes("selector not found") ||
    lowered.includes("permission denied")
  ) {
    return {
      policy: "NON_RETRYABLE",
      code,
      message,
      retryable: false,
      raw: error,
    };
  }

  return {
    policy: "UNKNOWN",
    code,
    message,
    retryable: true,
    raw: error,
  };
}
