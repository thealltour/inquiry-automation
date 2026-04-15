import type { ProviderExecutionResult } from "./contractTypes.js";

export function buildActionSuccess(params: {
  message: string;
  data?: Record<string, unknown>;
}): ProviderExecutionResult {
  return {
    success: true,
    message: params.message,
    data: params.data ?? {},
  };
}

export function buildActionFailure(params: {
  message: string;
  errorCode: string;
  data?: Record<string, unknown>;
}): ProviderExecutionResult {
  return {
    success: false,
    message: params.message,
    errorCode: params.errorCode,
    data: params.data ?? {},
  };
}

export function buildActionStopped(params: {
  message: string;
  data?: Record<string, unknown>;
}): ProviderExecutionResult {
  return {
    success: false,
    shouldStop: true,
    message: params.message,
    errorCode: "RUNTIME_STOPPED",
    data: params.data ?? {},
  };
}
