import type { SupabaseClient } from "@supabase/supabase-js";

import type { Job } from "../types";

/** bridge 비즈니스 결과 — HTTP 2xx 안에서만 사용 */
export type BridgeStatus = "success" | "fail" | "aborted";

/**
 * `POST /execute` 요청 바디 (고정 계약).
 * binary / multipart / stream 은 이번 PR 범위 밖.
 */
export interface BridgeExecuteRequest {
  jobId: string;
  siteType?: string;
  traceId?: string;
  payload?: Record<string, unknown>;
  meta?: {
    agentId?: string;
    attempt?: number;
    /** ISO-8601 */
    requestedAt?: string;
  };
}

/**
 * `POST /execute` 응답 바디 (고정 계약).
 * - HTTP status: transport 성공/실패
 * - `ok` / `status`: 비즈니스 결과
 */
export type BridgeExecuteResponse =
  | {
      ok: true;
      status: BridgeStatus;
      message?: string;
      metadata?: Record<string, unknown>;
      errorCode?: string;
    }
  | {
      ok: false;
      message?: string;
      errorCode?: string;
    };

/**
 * bridge 실행 입력 — jobs 경로(`job`)와 executions 경로(`executionId` + `payload`)를 모두 지원.
 */
export interface BridgeExecuteParams {
  /** `jobs` / reply_job 실행기 경로 */
  job?: Job;
  /** `executions` 테이블 경로 (PR-WORKER-8) */
  executionId?: string;
  /** `execution_attempts.id` — provider 이벤트·실행 이력 연결용 */
  attemptId?: string;
  /** provider 이벤트 적재 등 — 실 bridge 가 선택적으로 사용 */
  supabase?: SupabaseClient;
  traceId?: string;
  timeoutMs?: number;
  /** 요청 대기 중 주기적으로 호출 — true면 요청 중단(abort) */
  shouldStop?: () => boolean;
  /** `BridgeExecuteRequest.payload` 로 직렬화 */
  payload?: Record<string, unknown>;
  /** `BridgeExecuteRequest.meta` 와 병합(executor / worker 가 채움) */
  meta?: BridgeExecuteRequest["meta"];
}
