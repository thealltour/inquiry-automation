import type { ServerResponse } from "node:http";
import { sendJson } from "../app/http-util";

/** 공통 API 에러 JSON (`ok: false`) */
export interface ApiErrorResponse {
  ok: false;
  error: {
    code: string;
    message: string;
  };
}

export function sendError(
  res: ServerResponse,
  status: number,
  code: string,
  message: string
): void {
  const body: ApiErrorResponse = {
    ok: false,
    error: { code, message },
  };
  sendJson(res, status, body);
}
