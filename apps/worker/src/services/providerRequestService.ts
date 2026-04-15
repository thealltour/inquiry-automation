import type { SupabaseClient } from "@supabase/supabase-js";

import { ProviderErrorCodes } from "../bridges/providerErrorCodes";
import { workerConfig } from "../config/workerConfig";
import { createExecutionEventSafe } from "./executionEventService";

export type ProviderRequestParams = {
  supabase?: SupabaseClient;
  executionId?: string;
  attemptId?: string | null;
  path: string;
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  body?: unknown;
  headers?: Record<string, string>;
  /** execution_events 용 — action/pageRole 만 (민감·대용량 payload 금지) */
  providerEventContext?: {
    action: string;
    pageRole: string;
  };
};

function mapHttpStatusToErrorCode(status: number): string {
  switch (status) {
    case 400:
      return ProviderErrorCodes.HTTP_400;
    case 401:
      return ProviderErrorCodes.HTTP_401;
    case 403:
      return ProviderErrorCodes.HTTP_403;
    case 404:
      return ProviderErrorCodes.HTTP_404;
    case 409:
      return ProviderErrorCodes.HTTP_409;
    case 422:
      return ProviderErrorCodes.HTTP_422;
    case 429:
      return ProviderErrorCodes.HTTP_429;
    case 500:
      return ProviderErrorCodes.HTTP_500;
    case 502:
      return ProviderErrorCodes.HTTP_502;
    case 503:
      return ProviderErrorCodes.HTTP_503;
    case 504:
      return ProviderErrorCodes.HTTP_504;
    default:
      return ProviderErrorCodes.UNKNOWN_ERROR;
  }
}

/** HTTP 2xx — 비즈니스 `success` 해석은 `normalizeProviderResponse` */
export type ProviderRequestOk = {
  ok: true;
  status: number;
  body: unknown;
};

export type ProviderRequestErr = {
  ok: false;
  errorCode: string;
  error: string;
  status?: number;
  body?: unknown;
  rawText?: string;
};

export type ProviderRequestResult = ProviderRequestOk | ProviderRequestErr;

async function emitProviderFailed(
  supabase: SupabaseClient | undefined,
  executionId: string | undefined,
  attemptId: string | null | undefined,
  message: string,
  errorCode: string,
  metadata: Record<string, unknown>
): Promise<void> {
  if (!supabase || !executionId) return;
  await createExecutionEventSafe(supabase, {
    executionId,
    attemptId: attemptId ?? null,
    eventType: "PROVIDER_REQUEST_FAILED",
    eventStatus: "FAILED",
    message,
    errorCode,
    metadata,
  });
}

/**
 * myshop provider HTTP transport — JSON 파싱·상태 코드·네트워크 오류까지만 처리.
 * 비즈니스 `success`/`data` 해석은 `normalizeProviderResponse` (bridge 측).
 * `supabase` + `executionId` 가 있으면 `execution_events` 에 요청 시작/성공/실패를 남김.
 */
export async function sendProviderRequest(params: ProviderRequestParams): Promise<ProviderRequestResult> {
  const method = params.method ?? "POST";
  const base = workerConfig.myshopApiBaseUrl.replace(/\/$/, "");
  const path = params.path.startsWith("/") ? params.path : `/${params.path}`;
  const metaBase: Record<string, unknown> = {
    method,
    path,
    ...(params.providerEventContext?.action ? { action: params.providerEventContext.action } : {}),
    ...(params.providerEventContext?.pageRole ? { pageRole: params.providerEventContext.pageRole } : {}),
  };

  if (!workerConfig.myshopApiBaseUrl) {
    const err: ProviderRequestErr = {
      ok: false,
      errorCode: ProviderErrorCodes.CONFIG_ERROR,
      error: "Missing WORKER_MYSHOP_API_BASE_URL",
    };
    await emitProviderFailed(params.supabase, params.executionId, params.attemptId, err.error, err.errorCode, {
      ...metaBase,
    });
    return err;
  }

  if (params.supabase && params.executionId) {
    await createExecutionEventSafe(params.supabase, {
      executionId: params.executionId,
      attemptId: params.attemptId ?? null,
      eventType: "PROVIDER_REQUEST_STARTED",
      eventStatus: "INFO",
      message: `Provider request started: ${method} ${path}`,
      metadata: metaBase,
    });
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), workerConfig.myshopRequestTimeoutMs);

  try {
    const headers: Record<string, string> = {
      Accept: "application/json",
      ...(params.body !== undefined ? { "Content-Type": "application/json" } : {}),
      ...(workerConfig.myshopApiKey
        ? { Authorization: `Bearer ${workerConfig.myshopApiKey}` }
        : {}),
      ...(params.headers ?? {}),
    };

    const response = await fetch(`${base}${path}`, {
      method,
      headers,
      body:
        params.body !== undefined && method !== "GET" ? JSON.stringify(params.body) : undefined,
      signal: controller.signal,
    });

    const text = await response.text();
    let parsed: unknown = null;

    if (text) {
      try {
        parsed = JSON.parse(text) as unknown;
      } catch {
        if (response.ok) {
          const err: ProviderRequestErr = {
            ok: false,
            errorCode: ProviderErrorCodes.INVALID_PROVIDER_RESPONSE,
            error: "Provider returned non-JSON success response",
            rawText: text,
          };
          await emitProviderFailed(params.supabase, params.executionId, params.attemptId, err.error, err.errorCode, {
            ...metaBase,
            status: response.status,
          });
          return err;
        }
        parsed = null;
      }
    }

    const parsedObj =
      parsed && typeof parsed === "object" && !Array.isArray(parsed) ? (parsed as Record<string, unknown>) : null;

    if (!response.ok) {
      const msgFromBody =
        parsedObj &&
        (typeof parsedObj.error === "string"
          ? parsedObj.error
          : typeof parsedObj.message === "string"
            ? parsedObj.message
            : undefined);
      const err: ProviderRequestErr = {
        ok: false,
        errorCode: mapHttpStatusToErrorCode(response.status),
        error: msgFromBody ?? `Provider request failed with status ${response.status}`,
        status: response.status,
        body: parsed,
      };
      await emitProviderFailed(params.supabase, params.executionId, params.attemptId, err.error, err.errorCode, {
        ...metaBase,
        status: response.status,
        errorCode: err.errorCode,
      });
      return err;
    }

    if (params.supabase && params.executionId) {
      const hasData =
        parsed !== null &&
        parsed !== undefined &&
        typeof parsed === "object" &&
        !Array.isArray(parsed);
      await createExecutionEventSafe(params.supabase, {
        executionId: params.executionId,
        attemptId: params.attemptId ?? null,
        eventType: "PROVIDER_REQUEST_SUCCEEDED",
        eventStatus: "SUCCESS",
        message: `Provider request succeeded: ${method} ${path}`,
        metadata: {
          ...metaBase,
          status: response.status,
          hasData,
        },
      });
    }

    return {
      ok: true,
      body: parsed,
      status: response.status,
    };
  } catch (error: unknown) {
    const name = error instanceof Error ? error.name : "";
    if (name === "AbortError") {
      const err: ProviderRequestErr = {
        ok: false,
        errorCode: ProviderErrorCodes.TIMEOUT,
        error: `Provider request timeout after ${workerConfig.myshopRequestTimeoutMs}ms`,
      };
      await emitProviderFailed(params.supabase, params.executionId, params.attemptId, err.error, err.errorCode, {
        ...metaBase,
      });
      return err;
    }
    const message = error instanceof Error ? error.message : String(error);
    const err: ProviderRequestErr = {
      ok: false,
      errorCode: ProviderErrorCodes.NETWORK_ERROR,
      error: message || "Unknown network error",
    };
    await emitProviderFailed(params.supabase, params.executionId, params.attemptId, err.error, err.errorCode, {
      ...metaBase,
    });
    return err;
  } finally {
    clearTimeout(timeout);
  }
}
