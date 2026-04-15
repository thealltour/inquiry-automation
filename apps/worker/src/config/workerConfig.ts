import type { WorkerRuntimeConfig } from "../types/jobTypes";

function parsePositiveInt(value: string | undefined, fallback: number): number {
  if (!value) return fallback;
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) return fallback;
  if (parsed <= 0) return fallback;
  return Math.floor(parsed);
}

function parseNonNegativeInt(value: string | undefined, fallback: number): number {
  if (!value) return fallback;
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) return fallback;
  if (parsed < 0) return fallback;
  return Math.floor(parsed);
}

function parseString(value: string | undefined, fallback: string): string {
  const normalized = value?.trim();
  return normalized ? normalized : fallback;
}

/** provider 경로 — 선행 `/` 보장 */
function parsePath(value: string | undefined, fallback: string): string {
  const s = parseString(value, fallback);
  return s.startsWith("/") ? s : `/${s}`;
}

function parseMyshopBridgeMode(value: string | undefined): string {
  const v = parseString(value, "mock").toLowerCase();
  if (v === "real") return "real";
  return "mock";
}

/** 레거시 `WORKER_EXECUTION_POLL_INTERVAL_MS` — `WORKER_POLLING_INTERVAL_MS` 미설정 시에만 사용 */
function readPollingIntervalEnv(): string | undefined {
  const primary = process.env.WORKER_POLLING_INTERVAL_MS;
  if (primary !== undefined && String(primary).trim() !== "") return String(primary).trim();
  const legacy = process.env.WORKER_EXECUTION_POLL_INTERVAL_MS;
  if (legacy !== undefined && String(legacy).trim() !== "") return String(legacy).trim();
  return undefined;
}

export const workerConfig: WorkerRuntimeConfig = {
  pollingIntervalMs: parsePositiveInt(readPollingIntervalEnv(), 3000),
  heartbeatIntervalMs: parsePositiveInt(process.env.WORKER_HEARTBEAT_INTERVAL_MS, 30_000),
  staleThresholdMs: parsePositiveInt(process.env.WORKER_STALE_THRESHOLD_MS, 300_000),
  maxRetryCount: parseNonNegativeInt(process.env.WORKER_MAX_RETRY_COUNT, 5),
  retryBaseDelayMs: parsePositiveInt(process.env.WORKER_RETRY_BASE_DELAY_MS, 5000),
  retryMaxDelayMs: parsePositiveInt(process.env.WORKER_RETRY_MAX_DELAY_MS, 300_000),
  workerName: process.env.WORKER_NAME?.trim() || "default-worker",
  myshopBridgeMode: parseMyshopBridgeMode(process.env.WORKER_MYSHOP_BRIDGE_MODE),
  myshopApiBaseUrl: process.env.WORKER_MYSHOP_API_BASE_URL?.trim() || "",
  myshopApiKey: process.env.WORKER_MYSHOP_API_KEY?.trim() || "",
  myshopRequestTimeoutMs: parsePositiveInt(process.env.WORKER_MYSHOP_REQUEST_TIMEOUT_MS, 10_000),
  myshopExecutePath: parsePath(process.env.WORKER_MYSHOP_EXECUTE_PATH, "/executions/dispatch"),
  myshopHealthcheckPath: parsePath(process.env.WORKER_MYSHOP_HEALTHCHECK_PATH, "/healthcheck"),
};

export function validateWorkerConfig(): WorkerRuntimeConfig {
  if (workerConfig.heartbeatIntervalMs >= workerConfig.staleThresholdMs) {
    console.warn(
      "[WORKER][CONFIG][WARN] heartbeat interval should be smaller than stale threshold",
      {
        heartbeatIntervalMs: workerConfig.heartbeatIntervalMs,
        staleThresholdMs: workerConfig.staleThresholdMs,
      }
    );
  }

  if (workerConfig.retryBaseDelayMs > workerConfig.retryMaxDelayMs) {
    console.warn("[WORKER][CONFIG][WARN] retry base delay is greater than max delay", {
      retryBaseDelayMs: workerConfig.retryBaseDelayMs,
      retryMaxDelayMs: workerConfig.retryMaxDelayMs,
    });
  }

  if (workerConfig.pollingIntervalMs < 500) {
    console.warn("[WORKER][CONFIG][WARN] polling interval is too aggressive", {
      pollingIntervalMs: workerConfig.pollingIntervalMs,
    });
  }

  if (workerConfig.myshopBridgeMode === "real" && !workerConfig.myshopApiBaseUrl) {
    console.warn(
      "[WORKER][CONFIG][WARN] real myshop bridge mode requires WORKER_MYSHOP_API_BASE_URL"
    );
  }

  if (workerConfig.myshopBridgeMode === "real" && !workerConfig.myshopApiKey) {
    console.warn(
      "[WORKER][CONFIG][WARN] real myshop bridge mode without WORKER_MYSHOP_API_KEY (provider may reject requests)"
    );
  }

  if (workerConfig.myshopBridgeMode === "real" && !workerConfig.myshopExecutePath) {
    console.warn("[WORKER][CONFIG][WARN] real mode requires execute path (WORKER_MYSHOP_EXECUTE_PATH)");
  }

  return workerConfig;
}
