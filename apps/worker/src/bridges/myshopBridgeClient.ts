import { ExecutionBridge, type BridgeExecuteResult } from "./baseExecutionBridge";
import type {
  BridgeExecuteParams,
  BridgeExecuteRequest,
  BridgeExecuteResponse,
} from "./bridgeTypes";

export interface MyshopHttpBridgeOptions {
  baseUrl: string;
  defaultTimeoutMs: number;
  apiKey?: string;
}

function normalizeBase(url: string): string {
  return url.replace(/\/$/, "");
}

function parseJsonSafe(text: string): unknown {
  try {
    return JSON.parse(text) as unknown;
  } catch {
    return null;
  }
}

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

function readErrorCode(raw: Record<string, unknown>): string | undefined {
  const ec = raw.errorCode ?? raw.error_code ?? raw.code;
  if (typeof ec === "string" && ec.trim()) return ec.trim();
  return undefined;
}

function parseBridgeExecuteResponse(raw: unknown): BridgeExecuteResponse | null {
  if (!isRecord(raw)) return null;
  const errCode = readErrorCode(raw);
  if (raw.ok === true) {
    const st = raw.status;
    if (st === "success" || st === "fail" || st === "aborted") {
      return {
        ok: true,
        status: st,
        message: typeof raw.message === "string" ? raw.message : undefined,
        metadata: isRecord(raw.metadata) ? raw.metadata : undefined,
        errorCode: errCode,
      };
    }
    return null;
  }
  if (raw.ok === false) {
    return {
      ok: false,
      message: typeof raw.message === "string" ? raw.message : undefined,
      errorCode: errCode,
    };
  }
  return null;
}

function transportFailure(message: string, errorCode?: string): BridgeExecuteResult {
  return { success: false, error: message, errorCode };
}

function httpStatusToErrorCode(status: number): string | undefined {
  if (status === 400) return "BAD_REQUEST";
  if (status === 401 || status === 403) return "PERMISSION_DENIED";
  if (status === 429) return "RATE_LIMITED";
  if (status === 502) return "HTTP_502";
  if (status === 503) return "HTTP_503";
  if (status === 504) return "HTTP_504";
  if (status >= 500 && status <= 599) return "HTTP_503";
  return undefined;
}

function toBridgeResult(res: BridgeExecuteResponse): BridgeExecuteResult {
  if (res.ok === false) {
    return { success: false, error: res.message, errorCode: res.errorCode };
  }
  if (res.status === "aborted") {
    return {
      success: false,
      shouldStop: true,
      error: res.message,
      errorCode: res.errorCode ?? "STOPPED",
      data: res.metadata,
    };
  }
  if (res.status === "fail") {
    return {
      success: false,
      error: res.message,
      errorCode: res.errorCode,
      data: res.metadata,
    };
  }
  return {
    success: true,
    data: {
      ...res.metadata,
      message: res.message,
    },
  };
}

function buildRequestBody(params: BridgeExecuteParams): BridgeExecuteRequest {
  const requestedAt = params.meta?.requestedAt ?? new Date().toISOString();
  const jobId = params.job?.id ?? params.executionId;
  if (!jobId) {
    throw new Error("BridgeExecuteParams requires job.id or executionId for HTTP /execute");
  }
  return {
    jobId,
    siteType: params.job?.siteType || undefined,
    traceId: params.traceId,
    payload: params.payload,
    meta: {
      ...(params.meta ?? {}),
      requestedAt,
    },
  };
}

/**
 * HTTP 기반 myshop 실행 bridge — **`POST {baseUrl}/execute`** 만 사용, JSON 만.
 */
export class MyshopHttpBridgeClient extends ExecutionBridge {
  constructor(private readonly options: MyshopHttpBridgeOptions) {
    super();
  }

  override async execute(params: BridgeExecuteParams): Promise<BridgeExecuteResult> {
    const base = normalizeBase(this.options.baseUrl);
    if (!base) {
      return transportFailure("Myshop bridge base URL is not configured", "UNSUPPORTED_BRIDGE");
    }

    const timeoutMs = params.timeoutMs ?? this.options.defaultTimeoutMs;
    const url = `${base}/execute`;
    let body: BridgeExecuteRequest;
    try {
      body = buildRequestBody(params);
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      return transportFailure(msg, "BAD_REQUEST");
    }

    const ac = new AbortController();
    const timer = setTimeout(() => ac.abort(), timeoutMs);
    const poll = setInterval(() => {
      if (params.shouldStop?.()) ac.abort();
    }, 200);

    try {
      if (params.shouldStop?.()) {
        return {
          success: false,
          shouldStop: true,
          error: "Bridge request not sent (worker stopping)",
          errorCode: "STOPPED",
        };
      }

      const headers: Record<string, string> = {
        Accept: "application/json",
        "Content-Type": "application/json",
      };
      if (this.options.apiKey) {
        headers.Authorization = `Bearer ${this.options.apiKey}`;
      }

      let res: Response;
      try {
        res = await fetch(url, {
          method: "POST",
          headers,
          body: JSON.stringify(body),
          signal: ac.signal,
        });
      } catch (e) {
        const name = e instanceof Error ? e.name : "";
        const isAbort =
          name === "AbortError" || (e instanceof Error && e.message.toLowerCase().includes("abort"));
        if (isAbort) {
          if (params.shouldStop?.()) {
            return {
              success: false,
              shouldStop: true,
              error: "Bridge request aborted (worker stopping)",
              errorCode: "STOPPED",
            };
          }
          return transportFailure("Myshop bridge request timed out", "TIMEOUT");
        }
        const msg = e instanceof Error ? e.message : String(e);
        return transportFailure(`Myshop bridge network error: ${msg}`, "NETWORK_ERROR");
      }

      const text = await res.text();
      if (!res.ok) {
        const snippet = text.length > 400 ? `${text.slice(0, 400)}…` : text;
        const code = httpStatusToErrorCode(res.status);
        return transportFailure(
          `Myshop bridge HTTP ${res.status} ${res.statusText}${snippet ? `: ${snippet}` : ""}`,
          code
        );
      }

      if (!text.trim()) {
        return transportFailure("Myshop bridge returned empty response body", "BAD_REQUEST");
      }

      const parsed = parseJsonSafe(text);
      const payload = parseBridgeExecuteResponse(parsed);
      if (!payload) {
        return transportFailure("Myshop bridge returned invalid JSON shape", "INVALID_PAYLOAD");
      }

      return toBridgeResult(payload);
    } finally {
      clearTimeout(timer);
      clearInterval(poll);
    }
  }
}
