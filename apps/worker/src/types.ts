/** API `ReplyJobItemDto` 와 호환되는 최소 필드 (worker 내부용) */
export interface ReplyJobItem {
  id: string;
  inquiryId: string;
  siteType: string;
  targetAgentId: string;
  replyText: string;
  status: string;
  queuedAt: string;
  startedAt: string | null;
  finishedAt: string | null;
  retryCount: number;
  errorMessage: string | null;
  createdAt: string;
  updatedAt: string;
}

export type {
  ClassifiedExecutionError,
  ExecutionAttemptRow,
  ExecutionAttemptStatus,
  ExecutionEventRow,
  ExecutionEventStatus,
  ExecutionEventType,
  ExecutionFailurePolicy,
  ExecutionPayload,
  ExecutionRow,
  ExecutionStatus,
  ProviderPayloadValidationResult,
  WorkerRuntimeConfig,
} from "./types/jobTypes";

export type {
  ProviderActionType,
  ProviderExecutionCommand,
  ProviderExecutionResult,
  ProviderPageRole,
} from "./types/providerActionTypes";

export { ProviderActionTypes, ProviderPageRoles } from "./types/providerActionTypes";

export type { NormalizedProviderResponse, ProviderRawResponse } from "./types/providerResponseTypes";

/** executor 등에서 사용하는 job 별칭 */
export type Job = ReplyJobItem;

/**
 * `resolveSiteTypeForExecutor` 결과 — DB/API `site_type` 과 동일한 문자열 키.
 * (별칭으로 용도만 드러냄; 검증은 API 쪽 규칙을 따름)
 */
export type ResolvedSiteType = string;

export interface PullJobsResponse {
  items: ReplyJobItem[];
}

export type WorkerResultMode = "success" | "fail" | "random";

export type MyshopBridgeMode = "mock" | "http";

/** `MockMyshopBridge` 동작 (시뮬레이션) */
export type MyshopMockResult = "success" | "fail" | "aborted";

export interface WorkerConfig {
  agentId: string;
  /** `jobs/pull` 에만 전달; 생략 시 쿼리에서 제외 */
  siteType: string | undefined;
  baseUrl: string;
  pollIntervalMs: number;
  successRate: number;
  resultMode: WorkerResultMode;
  /** 고정 지연(ms). min/max 가 유효하면 무시 */
  processingDelayMs: number;
  delayMinMs: number | undefined;
  delayMaxMs: number | undefined;
  pullLimit: number;

  /** `POST {bridgeBaseUrl}/execute` — `myshopBridgeMode=http` 일 때 사용 */
  bridgeBaseUrl: string | undefined;
  bridgeTimeoutMs: number;
  bridgeApiKey: string | undefined;
  traceIdEnabled: boolean;
  myshopBridgeMode: MyshopBridgeMode;
  myshopMockResult: MyshopMockResult;

  /** Supabase — 설정 시 execution 조회/claim 루프 활성화 */
  supabaseUrl: string | undefined;
  supabaseKey: string | undefined;
  /** execution 전용 폴링 간격(ms) */
  executionPollIntervalMs: number;
  /** execution_attempts.worker_name 등 */
  workerName: string;
}
