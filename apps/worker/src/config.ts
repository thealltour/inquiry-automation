import { workerConfig } from "./config/workerConfig";
import type { MyshopBridgeMode, MyshopMockResult, WorkerConfig, WorkerResultMode } from "./types";

/**
 * Runtime contract:
 * - BACKEND_BASE_URL: backend API base URL (Docker: http://backend:3001)
 * - WORKER_BASE_URL: (legacy alias)
 * - WORKER_AGENT_ID: required
 */
function parseCliArgs(): Map<string, string> {
  const map = new Map<string, string>();
  for (const raw of process.argv.slice(2)) {
    if (!raw.startsWith("--")) continue;
    const inner = raw.slice(2);
    const eq = inner.indexOf("=");
    if (eq === -1) {
      map.set(inner.toLowerCase(), "true");
      continue;
    }
    const key = inner.slice(0, eq).toLowerCase();
    const value = inner.slice(eq + 1);
    map.set(key, value);
  }
  return map;
}

function pick(cli: Map<string, string>, keys: string[], envKey: string): string | undefined {
  for (const k of keys) {
    const v = cli.get(k);
    if (v !== undefined && v !== "") return v;
  }
  const fromEnv = process.env[envKey];
  if (fromEnv !== undefined && String(fromEnv).trim() !== "") return String(fromEnv).trim();
  return undefined;
}

function parsePositiveInt(value: string | undefined, fallback: number): number {
  if (value === undefined) return fallback;
  const n = Number.parseInt(value, 10);
  if (!Number.isFinite(n) || n < 1) return fallback;
  return n;
}

function parseNonNegNumber(value: string | undefined, fallback: number): number {
  if (value === undefined) return fallback;
  const n = Number.parseFloat(value);
  if (!Number.isFinite(n) || n < 0) return fallback;
  return n;
}

function parseResultMode(value: string | undefined): WorkerResultMode {
  if (value === "success" || value === "fail" || value === "random") return value;
  return "random";
}

function parseMyshopBridgeMode(value: string | undefined): MyshopBridgeMode {
  if (value === "http") return "http";
  return "mock";
}

function parseMyshopMockResult(value: string | undefined): MyshopMockResult {
  if (value === "fail" || value === "aborted") return value;
  return "success";
}

function parseBooleanFlag(value: string | undefined, defaultTrue: boolean): boolean {
  if (value === undefined) return defaultTrue;
  const v = value.trim().toLowerCase();
  if (v === "true" || v === "1" || v === "yes") return true;
  if (v === "false" || v === "0" || v === "no") return false;
  return defaultTrue;
}

function clamp01(n: number): number {
  if (n > 1) return 1;
  if (n < 0) return 0;
  return n;
}

/**
 * 환경변수(`WORKER_*`) 및 CLI(`--agent-id=...` 형태)에서 설정을 읽습니다. CLI 우선.
 * `agentId` 가 없으면 예외를 던져 fail-fast 합니다.
 */
export function loadConfig(): WorkerConfig {
  const cli = parseCliArgs();

  const agentId = pick(cli, ["agent-id", "agentid"], "WORKER_AGENT_ID");
  if (!agentId || agentId.trim() === "") {
    throw new Error(
      "Missing required agentId. Set WORKER_AGENT_ID or pass --agent-id=<uuid> (non-empty)."
    );
  }

  const siteTypeRaw = pick(cli, ["site-type", "sitetype"], "WORKER_SITE_TYPE");
  const siteType = siteTypeRaw && siteTypeRaw.trim() !== "" ? siteTypeRaw.trim() : undefined;

  const baseUrlRaw =
    pick(cli, ["base-url", "baseurl"], "WORKER_BASE_URL") ??
    process.env.BACKEND_BASE_URL ??
    "http://localhost:3001";
  const baseUrl = baseUrlRaw.replace(/\/$/, "");

  const pollIntervalMs = parsePositiveInt(
    pick(cli, ["poll-interval-ms", "pollintervalms"], "WORKER_POLL_INTERVAL_MS"),
    5000
  );

  const successRate = clamp01(
    parseNonNegNumber(pick(cli, ["success-rate", "successrate"], "WORKER_SUCCESS_RATE"), 0.8)
  );

  const resultMode = parseResultMode(
    pick(cli, ["result-mode", "resultmode"], "WORKER_RESULT_MODE")?.toLowerCase()
  );

  const processingDelayMs = parsePositiveInt(
    pick(cli, ["processing-delay-ms", "processingdelayms"], "WORKER_PROCESSING_DELAY_MS"),
    3000
  );

  const delayMinRaw = pick(cli, ["delay-min-ms", "delayminms"], "WORKER_PROCESSING_DELAY_MIN_MS");
  const delayMaxRaw = pick(cli, ["delay-max-ms", "delaymaxms"], "WORKER_PROCESSING_DELAY_MAX_MS");
  let delayMinMs: number | undefined;
  let delayMaxMs: number | undefined;
  if (delayMinRaw !== undefined && delayMaxRaw !== undefined) {
    const a = Number.parseInt(delayMinRaw, 10);
    const b = Number.parseInt(delayMaxRaw, 10);
    if (Number.isFinite(a) && Number.isFinite(b) && a >= 0 && b >= a) {
      delayMinMs = a;
      delayMaxMs = b;
    }
  }

  const pullLimit = parsePositiveInt(
    pick(cli, ["pull-limit", "pulllimit"], "WORKER_PULL_LIMIT"),
    10
  );

  const bridgeBaseUrlRaw = pick(
    cli,
    ["bridge-base-url", "bridgebaseurl"],
    "WORKER_BRIDGE_BASE_URL"
  );
  const bridgeBaseUrl =
    bridgeBaseUrlRaw && bridgeBaseUrlRaw.trim() !== ""
      ? bridgeBaseUrlRaw.replace(/\/$/, "")
      : undefined;

  const bridgeTimeoutMs = parsePositiveInt(
    pick(cli, ["bridge-timeout-ms", "bridgetimeoutms"], "WORKER_BRIDGE_TIMEOUT_MS"),
    15_000
  );

  const bridgeApiKey = pick(cli, ["bridge-api-key", "bridgeapikey"], "WORKER_BRIDGE_API_KEY");

  const traceIdEnabled = parseBooleanFlag(
    pick(cli, ["trace-id-enabled", "traceidenabled"], "WORKER_TRACE_ID_ENABLED"),
    true
  );

  const myshopBridgeMode = parseMyshopBridgeMode(
    pick(cli, ["myshop-bridge-mode", "myshopbridgemode"], "WORKER_MYSHOP_BRIDGE_MODE")?.toLowerCase()
  );

  const myshopMockResult = parseMyshopMockResult(
    pick(cli, ["myshop-mock-result", "myshopmockresult"], "WORKER_MYSHOP_MOCK_RESULT")?.toLowerCase()
  );

  const supabaseUrlRaw = pick(cli, ["supabase-url", "supabaseurl"], "WORKER_SUPABASE_URL");
  const supabaseUrl =
    supabaseUrlRaw && supabaseUrlRaw.trim() !== "" ? supabaseUrlRaw.trim().replace(/\/$/, "") : undefined;

  const supabaseKeyRaw = pick(
    cli,
    ["supabase-key", "supabasekey", "supabase-service-role-key", "supabaseservicerolekey"],
    "WORKER_SUPABASE_KEY"
  );
  const supabaseKey =
    supabaseKeyRaw && supabaseKeyRaw.trim() !== "" ? supabaseKeyRaw.trim() : undefined;

  /** execution 폴링 간격 — `workerConfig`와 동일 소스(환경 변수는 `workerConfig.ts` 참고) */
  const executionPollIntervalMs = workerConfig.pollingIntervalMs;

  const workerNameRaw = pick(cli, ["worker-name", "workername"], "WORKER_NAME");
  const workerName =
    workerNameRaw && workerNameRaw.trim() !== "" ? workerNameRaw.trim() : workerConfig.workerName;

  return {
    agentId: agentId.trim(),
    siteType,
    baseUrl,
    pollIntervalMs,
    successRate,
    resultMode,
    processingDelayMs,
    delayMinMs,
    delayMaxMs,
    pullLimit,
    bridgeBaseUrl,
    bridgeTimeoutMs,
    bridgeApiKey: bridgeApiKey && bridgeApiKey.trim() !== "" ? bridgeApiKey.trim() : undefined,
    traceIdEnabled,
    myshopBridgeMode,
    myshopMockResult,
    supabaseUrl,
    supabaseKey,
    executionPollIntervalMs,
    workerName,
  };
}
