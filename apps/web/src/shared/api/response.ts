import { ParseError } from "@/shared/api/errors";
import type { ApiErrorResponse, JsonLike } from "@/shared/api/types";

function isJsonContentType(contentType: string | null) {
  return contentType?.toLowerCase().includes("application/json") ?? false;
}

export async function parseResponseBody(response: Response): Promise<JsonLike | string | null> {
  if (response.status === 204) {
    return null;
  }

  const contentType = response.headers.get("content-type");

  if (isJsonContentType(contentType)) {
    try {
      return (await response.json()) as JsonLike;
    } catch (error) {
      throw new ParseError("JSON 응답을 해석하지 못했습니다.", error);
    }
  }

  try {
    return await response.text();
  } catch (error) {
    throw new ParseError("텍스트 응답을 읽지 못했습니다.", error);
  }
}

export function getApiErrorResponse(payload: unknown): ApiErrorResponse | null {
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    return null;
  }

  return payload as ApiErrorResponse;
}
