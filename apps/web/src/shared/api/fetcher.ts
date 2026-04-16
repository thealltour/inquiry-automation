import { ApiError, NetworkError } from "@/shared/api/errors";
import { buildApiUrl } from "@/shared/api/client";
import { getApiErrorResponse, parseResponseBody } from "@/shared/api/response";

function createRequestInit(init?: RequestInit): RequestInit {
  return {
    ...init,
    headers: {
      Accept: "application/json",
      ...(init?.headers ?? {}),
    },
  };
}

export async function request<TResponse>(
  path: string,
  init?: RequestInit
): Promise<TResponse> {
  let response: Response;

  try {
    response = await fetch(buildApiUrl(path), createRequestInit(init));
  } catch (error) {
    throw new NetworkError("서버에 연결하지 못했습니다.", error);
  }

  const payload = await parseResponseBody(response);

  if (!response.ok) {
    const errorPayload = getApiErrorResponse(payload);

    throw new ApiError({
      status: response.status,
      code: errorPayload?.error ?? "http_error",
      message:
        errorPayload?.message ??
        (typeof payload === "string" && payload.trim() !== ""
          ? payload
          : "요청 처리 중 오류가 발생했습니다."),
      details: payload,
    });
  }

  return payload as TResponse;
}

export function apiGet<TResponse>(path: string, init?: RequestInit) {
  return request<TResponse>(path, {
    ...init,
    method: "GET",
  });
}

export function apiPost<TRequest, TResponse>(
  path: string,
  body?: TRequest,
  init?: RequestInit
) {
  return request<TResponse>(path, {
    ...init,
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}
