/** HTTP `/execute` 요청(JSON) — worker `BridgeExecuteRequest` 와 동일 계약 */
export interface HttpExecuteBody {
  jobId: string;
  siteType?: string;
  traceId?: string;
  payload?: Record<string, unknown>;
  meta?: {
    agentId?: string;
    attempt?: number;
    requestedAt?: string;
  };
  /** extension 대기 시간 덮어쓰기(선택) */
  timeoutMs?: number;
}

export type BridgeExecuteResponse =
  | {
      ok: true;
      status: "success" | "fail" | "aborted";
      message?: string;
      metadata?: Record<string, unknown>;
    }
  | { ok: false; message?: string };
