/** execution 워커 런타임 운영 파라미터 (`workerConfig.ts` 단일 소스) */
export type WorkerRuntimeConfig = {
  pollingIntervalMs: number;
  heartbeatIntervalMs: number;
  staleThresholdMs: number;
  maxRetryCount: number;
  retryBaseDelayMs: number;
  retryMaxDelayMs: number;
  workerName: string;
  /** execution myshop bridge: `mock` | `real` (provider HTTP) */
  myshopBridgeMode: string;
  myshopApiBaseUrl: string;
  myshopApiKey: string;
  myshopRequestTimeoutMs: number;
  /** provider dispatch POST 경로 (선행 `/` 권장) */
  myshopExecutePath: string;
  /** provider healthcheck GET/POST 경로 */
  myshopHealthcheckPath: string;
};

/**
 * `executions.payload` 최소 필드 — 확장은 인덱스 시그니처로 허용.
 * provider 응답 표준은 `types/providerResponseTypes.ts` 및 `normalizeProviderResponse` (success·data·message·errorCode·shouldStop).
 */
export type ExecutionPayload = {
  action?: string;
  pageRole?: "REQUEST_PAGE" | "CONFIRM_PAGE" | "KEEPALIVE_PAGE";
  bridgeMode?: "mock" | "real";
  merchantId?: string;
  shopId?: string;
  targetId?: string;
  targetIds?: string[];
  metadata?: Record<string, unknown>;
  [key: string]: unknown;
};

/** `providerPayloadValidator` / `buildProviderExecutionCommand` 공통 검증 결과 */
export type ProviderPayloadValidationResult =
  | { ok: true }
  | {
      ok: false;
      error: string;
      errorCode: string;
      field?: string;
    };

/**
 * `execution_events.event_type`
 * - WORKER_BOOT: DB 미저장(후속 system_events 등)
 * - EXECUTION_HEARTBEAT: 타입만 예약, 정상 주기 heartbeat 는 DB 미적재
 */
export type ExecutionEventType =
  | "EXECUTION_PICKED"
  | "EXECUTION_CLAIMED"
  | "BRIDGE_SELECTED"
  | "ATTEMPT_STARTED"
  | "PROVIDER_REQUEST_STARTED"
  | "PROVIDER_REQUEST_SUCCEEDED"
  | "PROVIDER_REQUEST_FAILED"
  | "EXECUTION_HEARTBEAT"
  | "EXECUTION_STOPPED"
  | "EXECUTION_RETRY_SCHEDULED"
  | "EXECUTION_FAILED_FINAL"
  | "EXECUTION_SUCCEEDED"
  | "EXECUTION_RECOVERED"
  | "EXECUTION_EXCEPTION"
  | "HEARTBEAT_ERROR";

export type ExecutionEventStatus =
  | "INFO"
  | "SUCCESS"
  | "FAILED"
  | "STOPPED"
  | "RETRY"
  | "RECOVERED";

export type ExecutionEventRow = {
  id: string;
  execution_id: string;
  attempt_id?: string | null;
  event_type: ExecutionEventType;
  event_status?: ExecutionEventStatus | null;
  message?: string | null;
  error_code?: string | null;
  metadata?: unknown;
  created_at: string;
};

export type ExecutionStatus = "PENDING" | "RUNNING" | "SUCCESS" | "FAILED" | "STOPPED";

export type ExecutionFailurePolicy = "RETRYABLE" | "NON_RETRYABLE" | "STOPPED" | "UNKNOWN";

export type ClassifiedExecutionError = {
  policy: ExecutionFailurePolicy;
  code: string;
  message: string;
  retryable: boolean;
  raw?: unknown;
};

export type ExecutionAttemptStatus = "RUNNING" | "SUCCESS" | "FAILED" | "STOPPED";

/** `execution_attempts` 테이블 행 (Supabase snake_case) */
export type ExecutionAttemptRow = {
  id: string;
  execution_id: string;
  attempt_no: number;
  status: ExecutionAttemptStatus;
  started_at: string;
  finished_at?: string | null;
  error?: string | null;
  result?: unknown;
  worker_name?: string | null;
  trigger_reason?: string | null;
  created_at: string;
};

/** `executions` 테이블 조회/claim 용 최소 행 타입 */
export interface ExecutionRow {
  id: string;
  status: ExecutionStatus;
  bridge_type?: string | null;
  /** DB 컬럼명이 provider 인 경우 bridgeResolver 에서 사용 */
  provider?: string | null;
  payload?: unknown;
  created_at: string;
  started_at?: string | null;
  /** DB `updated_at` — heartbeat 등 확장 시 사용 */
  updated_at?: string | null;
  finished_at?: string | null;
  result?: unknown;
  error?: string | null;
  /** 완료된 재시도 스케줄 횟수(기본 0) */
  retry_count?: number | null;
  max_retry_count?: number | null;
  next_retry_at?: string | null;
  /** RUNNING 동안 마지막 생존 신호 (PR-WORKER-14) */
  heartbeat_at?: string | null;
}
