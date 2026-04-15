import { ProviderErrorCodes } from "../bridges/providerErrorCodes";
import type { NormalizedProviderResponse, ProviderRawResponse } from "../types/providerResponseTypes";

function isObject(value: unknown): value is Record<string, unknown> {
  return value !== null && value !== undefined && typeof value === "object" && !Array.isArray(value);
}

function pickMessage(input: ProviderRawResponse): string {
  if (typeof input.message === "string" && input.message.trim()) {
    return input.message.trim();
  }

  if (typeof input.error === "string" && input.error.trim()) {
    return input.error.trim();
  }

  return "";
}

function pickErrorCode(input: ProviderRawResponse): string {
  if (typeof input.errorCode === "string" && input.errorCode.trim()) {
    return input.errorCode.trim();
  }

  return ProviderErrorCodes.UNKNOWN_ERROR;
}

function pickExplicitErrorCode(input: ProviderRawResponse): string | undefined {
  if (typeof input.errorCode === "string" && input.errorCode.trim()) {
    return input.errorCode.trim();
  }
  return undefined;
}

function pickData(input: ProviderRawResponse): unknown {
  if (input.data !== undefined) return input.data;
  if (input.result !== undefined) return input.result;
  if (input.payload !== undefined) return input.payload;
  return undefined;
}

/**
 * provider JSON 본문을 표준 필드(`success`·`data`·`message`·`errorCode`·`shouldStop`)로 정규화.
 * - `ok: false` : 본문 형식이 계약에 맞지 않음 (transport 2xx 이후에도 발생 가능)
 */
export function normalizeProviderResponse(raw: unknown): NormalizedProviderResponse {
  if (!isObject(raw)) {
    return {
      ok: false,
      message: "Provider response must be an object",
      errorCode: ProviderErrorCodes.INVALID_PROVIDER_RESPONSE,
      raw,
    };
  }

  const input = raw as ProviderRawResponse;
  const hasSuccess = typeof input.success === "boolean";
  const hasShouldStop = typeof input.shouldStop === "boolean";
  const message = pickMessage(input);
  const errorCode = pickErrorCode(input);
  const data = pickData(input);

  if (!hasSuccess) {
    return {
      ok: false,
      message: "Provider response missing boolean success field",
      errorCode: ProviderErrorCodes.INVALID_PROVIDER_RESPONSE,
      raw: input,
    };
  }

  if (input.success === true) {
    const explicit = pickExplicitErrorCode(input);
    const normalizedCode =
      explicit && explicit !== ProviderErrorCodes.UNKNOWN_ERROR ? explicit : undefined;

    return {
      ok: true,
      success: true,
      shouldStop: false,
      message: message || undefined,
      errorCode: normalizedCode,
      data,
      raw: input,
    };
  }

  const stopped = hasShouldStop ? input.shouldStop === true : false;

  return {
    ok: true,
    success: false,
    shouldStop: stopped,
    message: message || "Provider reported failure",
    errorCode,
    data,
    raw: input,
  };
}
