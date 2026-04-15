===== FILE: package.json =====
{
  "name": "customer-inquiry-automation",
  "private": true,
  "packageManager": "pnpm@9.15.0",
  "scripts": {
    "dev:api": "pnpm --filter @customer-inquiry-automation/api dev",
    "dev:worker": "pnpm --filter @customer-inquiry-automation/worker dev",
    "worker:sim": "pnpm --filter @customer-inquiry-automation/worker run sim",
    "worker:myshop:mock": "pnpm --filter @customer-inquiry-automation/worker run sim -- --myshop-bridge-mode=mock",
    "worker:myshop:http": "pnpm --filter @customer-inquiry-automation/worker run sim -- --myshop-bridge-mode=http",
    "bridge:stub": "pnpm --filter @customer-inquiry-automation/worker run bridge:stub",
    "bridge:dev": "pnpm --filter @customer-inquiry-automation/bridge-server run dev",
    "bridge:start": "pnpm --filter @customer-inquiry-automation/bridge-server run start",
    "worker:bridge": "pnpm worker:myshop:http",
    "worker:myshop:dev": "pnpm worker:myshop:http -- --bridge-base-url=http://127.0.0.1:3020",
    "docker:up": "docker compose -f infra/docker/compose/docker-compose.yml up --build",
    "docker:down": "docker compose -f infra/docker/compose/docker-compose.yml down"
  }
}

===== END FILE =====

===== FILE: pnpm-workspace.yaml =====
packages:
  - "apps/*"
  - "packages/*"

===== END FILE =====

===== FILE: tsconfig.json =====
[NOT FOUND]
===== END FILE =====

===== FILE: tsconfig.base.json =====
[NOT FOUND]
===== END FILE =====

===== FILE: .env.example =====
# 공통 환경 변수 (placeholder)
NODE_ENV=development
LOG_LEVEL=debug
API_BASE_URL=http://localhost:3000
DATABASE_URL=postgresql://user:pass@localhost:5432/dbname
REDIS_URL=redis://localhost:6379

# Worker execution 파이프라인 (`apps/worker/src/config/workerConfig.ts`)
# WORKER_POLLING_INTERVAL_MS=3000
# WORKER_HEARTBEAT_INTERVAL_MS=30000
# WORKER_STALE_THRESHOLD_MS=300000
# WORKER_MAX_RETRY_COUNT=5
# WORKER_RETRY_BASE_DELAY_MS=5000
# WORKER_RETRY_MAX_DELAY_MS=300000
# WORKER_NAME=default-worker
# 레거시: WORKER_EXECUTION_POLL_INTERVAL_MS (WORKER_POLLING_INTERVAL_MS 가 없을 때만 사용)

# Myshop provider execution bridge (`WORKER_MYSHOP_BRIDGE_MODE`: mock | real)
# WORKER_MYSHOP_BRIDGE_MODE=mock
# WORKER_MYSHOP_API_BASE_URL=https://provider.example.com
# WORKER_MYSHOP_API_KEY=
# WORKER_MYSHOP_REQUEST_TIMEOUT_MS=10000
# WORKER_MYSHOP_EXECUTE_PATH=/executions/dispatch
# WORKER_MYSHOP_HEALTHCHECK_PATH=/healthcheck

===== END FILE =====

===== FILE: apps/backend/package.json =====
[NOT FOUND]
===== END FILE =====

===== FILE: apps/backend/src/main.ts =====
[NOT FOUND]
===== END FILE =====

===== FILE: apps/backend/src/index.ts =====
[NOT FOUND]
===== END FILE =====

===== FILE: apps/backend/src/app.ts =====
[NOT FOUND]
===== END FILE =====

===== FILE: apps/backend/src/config/** =====
[NOT FOUND OR GLOB PLACEHOLDER: 경로 패턴 항목입니다.]
===== END FILE =====

===== FILE: apps/backend/src/env/** =====
[NOT FOUND OR GLOB PLACEHOLDER: 경로 패턴 항목입니다.]
===== END FILE =====

===== FILE: apps/api/package.json =====
{
  "name": "@customer-inquiry-automation/api",
  "version": "0.0.0",
  "private": true,
  "scripts": {
    "dev": "tsc && node dist/main.js",
    "build": "tsc",
    "start": "node dist/main.js"
  },
  "dependencies": {
    "@customer-inquiry-automation/types": "workspace:*",
    "pg": "^8.13.1"
  },
  "devDependencies": {
    "@types/pg": "^8.11.10",
    "@types/node": "^22.10.0",
    "typescript": "^5.7.2"
  }
}

===== END FILE =====

===== FILE: apps/api/main.ts =====
import * as http from "node:http";
import { sendError } from "./src/common/errors";
import { handleApiRequest } from "./src/app/routes";

const port = Number(process.env.PORT) || 3001;
const logLevel = process.env.API_LOG_LEVEL ?? "info";

function log(message: string) {
  console.log(`[api][${logLevel}] ${message}`);
}

const server = http.createServer(async (req, res) => {
  if (req.method === "GET" && req.url?.split("?")[0] === "/health") {
    res.writeHead(200, { "Content-Type": "application/json; charset=utf-8" });
    res.end(JSON.stringify({ ok: true, service: "api" }));
    return;
  }

  try {
    const handled = await handleApiRequest(req, res);
    if (!handled) {
      sendError(res, 404, "not_found", "The requested resource was not found");
    }
  } catch (e) {
    log(`unhandled error: ${String(e)}`);
    if (!res.headersSent) {
      sendError(res, 500, "internal_error", "An unexpected error occurred");
    }
  }
});

server.listen(port, "0.0.0.0", () => {
  log(`listening on ${port} (agents register/heartbeat + DB)`);
});

===== END FILE =====

===== FILE: apps/api/src/app/routes.ts =====
import type { IncomingMessage, ServerResponse } from "node:http";
import { sendError } from "../common/errors";
import type { RouteContext, RouteDef } from "./route-types";
import { agentsRouteDefs } from "../modules/agents/agents.routes";
import {
  inquiriesRouteDefsPartA,
  inquiriesRouteDefsPartB,
} from "../modules/inquiries/inquiries.routes";
import { repliesRouteDefs } from "../modules/replies/replies.routes";
import { jobsRouteDefs } from "../modules/jobs/jobs.routes";
import { pushRouteDefs } from "../modules/push/push.routes";

/**
 * 등록 순서가 매칭 우선순위입니다.
 * (예: `/inquiries/:id/drafts` 가 `/inquiries/:id` 보다 먼저와야 함)
 */
export const apiRouteDefs: RouteDef[] = [
  ...agentsRouteDefs,
  ...inquiriesRouteDefsPartA,
  ...repliesRouteDefs,
  ...inquiriesRouteDefsPartB,
  ...jobsRouteDefs,
  ...pushRouteDefs,
];

function readJsonBody(req: IncomingMessage): Promise<unknown> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    req.on("data", (chunk) => chunks.push(Buffer.from(chunk)));
    req.on("end", () => {
      const raw = Buffer.concat(chunks).toString("utf8").trim();
      if (!raw) {
        resolve({});
        return;
      }
      try {
        resolve(JSON.parse(raw) as unknown);
      } catch {
        reject(new Error("invalid_json"));
      }
    });
    req.on("error", reject);
  });
}

/**
 * `/health` 제외 API 라우팅. 처리했으면 true.
 */
export async function handleApiRequest(
  req: IncomingMessage,
  res: ServerResponse
): Promise<boolean> {
  const url = new URL(req.url || "/", "http://127.0.0.1");
  let pathname = url.pathname;
  if (pathname.length > 1 && pathname.endsWith("/")) {
    pathname = pathname.slice(0, -1);
  }

  let body: unknown = undefined;
  if (req.method !== "GET" && req.method !== "HEAD") {
    const ct = (req.headers["content-type"] || "").toLowerCase();
    if (ct.includes("application/json")) {
      try {
        body = await readJsonBody(req);
      } catch {
        sendError(res, 400, "invalid_json", "Request body must be valid JSON");
        return true;
      }
    }
  }

  for (const route of apiRouteDefs) {
    if (route.method !== req.method) continue;
    const params = route.match(pathname);
    if (params === null) continue;

    const ctx: RouteContext = {
      pathname,
      searchParams: url.searchParams,
      body,
      params,
    };

    await Promise.resolve(route.handler(req, res, ctx));
    return true;
  }

  return false;
}

===== END FILE =====

===== FILE: apps/api/src/db/pg.ts =====
import { Pool, type QueryResult, type QueryResultRow } from "pg";

let pool: Pool | null = null;

/**
 * 공유 `pg.Pool` 싱글톤. `DATABASE_URL` 환경 변수를 사용합니다.
 */
export function getPool(): Pool {
  if (!pool) {
    const connectionString = process.env.DATABASE_URL;
    if (!connectionString || connectionString.trim() === "") {
      throw new Error("DATABASE_URL is not set or empty");
    }
    pool = new Pool({
      connectionString,
      max: 10,
    });
  }
  return pool;
}

/**
 * 파라미터 바인딩 쿼리 실행.
 */
export async function query<T extends QueryResultRow = QueryResultRow>(
  text: string,
  params?: unknown[]
): Promise<QueryResult<T>> {
  return getPool().query<T>(text, params);
}

===== END FILE =====

===== FILE: apps/worker/package.json =====
{
  "name": "@customer-inquiry-automation/worker",
  "version": "0.0.0",
  "private": true,
  "scripts": {
    "dev": "tsc && node dist/main.js",
    "build": "tsc",
    "start": "node dist/main.js",
    "sim": "tsc && node dist/main.js",
    "myshop:mock": "tsc && node dist/main.js -- --myshop-bridge-mode=mock",
    "myshop:http": "tsc && node dist/main.js -- --myshop-bridge-mode=http",
    "bridge:stub": "tsc && node dist/dev-bridge/server.js"
  },
  "dependencies": {
    "@supabase/supabase-js": "^2.49.1"
  },
  "devDependencies": {
    "@types/node": "^22.10.0",
    "typescript": "^5.7.2"
  }
}

===== END FILE =====

===== FILE: apps/worker/src/main.ts =====
import { createJobsApi } from "./api/jobsApi";
import { createBridgesFromConfig } from "./bridges/createBridges";
import { loadConfig } from "./config";
import { validateWorkerConfig, workerConfig } from "./config/workerConfig";
import { log } from "./logger";
import {
  createExecutionWorkerContext,
  startExecutionWorkerLoop,
} from "./worker";
import { runPollingLoop } from "./worker/runPollingLoop";

let shuttingDown = false;
let executionPollTimer: ReturnType<typeof setInterval> | undefined;

function requestShutdown(signal: string): void {
  if (shuttingDown) return;
  shuttingDown = true;
  if (executionPollTimer) {
    clearInterval(executionPollTimer);
    executionPollTimer = undefined;
  }
  log("WORKER", `shutdown requested (${signal}), finishing current step…`);
}

async function main(): Promise<void> {
  const config = loadConfig();
  validateWorkerConfig();
  console.log("[WORKER][BOOT]", {
    pollingIntervalMs: workerConfig.pollingIntervalMs,
    heartbeatIntervalMs: workerConfig.heartbeatIntervalMs,
    staleThresholdMs: workerConfig.staleThresholdMs,
    maxRetryCount: workerConfig.maxRetryCount,
    retryBaseDelayMs: workerConfig.retryBaseDelayMs,
    retryMaxDelayMs: workerConfig.retryMaxDelayMs,
    workerName: config.workerName,
    myshopBridgeMode: workerConfig.myshopBridgeMode,
    myshopApiBaseUrl: workerConfig.myshopApiBaseUrl ? "(set)" : "(empty)",
    myshopRequestTimeoutMs: workerConfig.myshopRequestTimeoutMs,
    myshopExecutePath: workerConfig.myshopExecutePath,
    myshopHealthcheckPath: workerConfig.myshopHealthcheckPath,
  });

  log("WORKER", "simulator worker starting", {
    baseUrl: config.baseUrl,
    agentId: config.agentId,
    siteType: config.siteType ?? "(any)",
    pollIntervalMs: config.pollIntervalMs,
    resultMode: config.resultMode,
    successRate: config.resultMode === "random" ? config.successRate : "n/a",
    delay:
      config.delayMinMs !== undefined && config.delayMaxMs !== undefined
        ? `random ${config.delayMinMs}–${config.delayMaxMs} ms`
        : `${config.processingDelayMs} ms`,
    pullLimit: config.pullLimit,
    myshopBridgeMode: config.myshopBridgeMode,
    bridgeBaseUrl: config.bridgeBaseUrl ?? "(unset)",
    bridgeTimeoutMs: config.bridgeTimeoutMs,
    traceIdEnabled: config.traceIdEnabled,
    myshopMockResult: config.myshopMockResult,
    supabaseUrl: config.supabaseUrl ?? "(unset)",
    executionPollIntervalMs: workerConfig.pollingIntervalMs,
    workerName: config.workerName,
  });

  const api = createJobsApi(config.baseUrl);
  const bridges = createBridgesFromConfig(config);

  const execCtx = createExecutionWorkerContext(config, bridges);
  if (execCtx) {
    log("WORKER", "execution pipeline enabled (Supabase executions)", {
      intervalMs: workerConfig.pollingIntervalMs,
    });
    executionPollTimer = startExecutionWorkerLoop(workerConfig.pollingIntervalMs, execCtx);
  } else {
    log(
      "WORKER",
      "execution pipeline disabled (set WORKER_SUPABASE_URL and WORKER_SUPABASE_KEY to enable)"
    );
  }

  process.once("SIGINT", () => requestShutdown("SIGINT"));
  process.once("SIGTERM", () => requestShutdown("SIGTERM"));

  const shouldStop = (): boolean => shuttingDown;

  try {
    await runPollingLoop(api, config, shouldStop, bridges);
  } catch (e) {
    log("WORKER", "fatal error in polling loop", e);
    process.exitCode = 1;
  }

  log("WORKER", "exiting");
}

main().catch((e) => {
  console.error("[WORKER] startup failed:", e);
  process.exit(1);
});

===== END FILE =====

===== FILE: apps/worker/src/index.ts =====
[NOT FOUND]
===== END FILE =====

===== FILE: apps/worker/src/bootstrap/** =====
[NOT FOUND OR GLOB PLACEHOLDER: 경로 패턴 항목입니다.]
===== END FILE =====

===== FILE: apps/worker/src/config.ts =====
import { workerConfig } from "./config/workerConfig";
import type { MyshopBridgeMode, MyshopMockResult, WorkerConfig, WorkerResultMode } from "./types";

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
    pick(cli, ["base-url", "baseurl"], "WORKER_BASE_URL") ?? "http://127.0.0.1:3001";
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

===== END FILE =====

===== FILE: apps/worker/src/config/workerConfig.ts =====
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

===== END FILE =====

===== FILE: apps/worker/src/env/** =====
[NOT FOUND OR GLOB PLACEHOLDER: 경로 패턴 항목입니다.]
===== END FILE =====

===== FILE: apps/worker/src/dev-bridge/server.ts =====
/**
 * 로컬 Bridge Dev Stub — `POST /execute` 만 제공 (JSON).
 * 실행: 루트 `pnpm bridge:stub` (apps/worker 의 `bridge:stub` 스크립트)
 */
import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import { URL } from "node:url";
import type { BridgeExecuteRequest, BridgeExecuteResponse, BridgeStatus } from "../bridges/bridgeTypes";

const PORT = Number.parseInt(process.env.BRIDGE_PORT ?? "3010", 10);
const MODE = (process.env.BRIDGE_MODE ?? "success").toLowerCase();
const DELAY_MS = Number.parseInt(process.env.BRIDGE_DELAY_MS ?? "0", 10);
const SUCCESS_RATE = Math.min(
  1,
  Math.max(0, Number.parseFloat(process.env.BRIDGE_SUCCESS_RATE ?? "0.8"))
);

function bridgeLog(line: string): void {
  console.log(`[BRIDGE] ${line}`);
}

function readBody(req: IncomingMessage): Promise<string> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    req.on("data", (c) => chunks.push(Buffer.isBuffer(c) ? c : Buffer.from(c)));
    req.on("end", () => resolve(Buffer.concat(chunks).toString("utf8")));
    req.on("error", reject);
  });
}

function sleep(ms: number): Promise<void> {
  return new Promise((r) => setTimeout(r, ms));
}

function responseForStatus(status: BridgeStatus): BridgeExecuteResponse {
  if (status === "success") {
    return { ok: true, status: "success", message: "Executed successfully" };
  }
  if (status === "fail") {
    return { ok: true, status: "fail", message: "Simulated failure" };
  }
  return { ok: true, status: "aborted", message: "Simulated abort" };
}

async function handleExecute(
  req: IncomingMessage,
  res: ServerResponse,
  bodyText: string
): Promise<void> {
  let parsed: unknown;
  try {
    parsed = bodyText.trim() === "" ? null : JSON.parse(bodyText);
  } catch {
    res.statusCode = 400;
    res.setHeader("Content-Type", "application/json");
    res.end(JSON.stringify({ ok: false, message: "Invalid JSON body" }));
    return;
  }

  const reqObj = parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : null;
  const jobId =
    reqObj && typeof (reqObj as BridgeExecuteRequest).jobId === "string"
      ? (reqObj as BridgeExecuteRequest).jobId
      : "(unknown)";
  const traceId =
    reqObj && typeof (reqObj as BridgeExecuteRequest).traceId === "string"
      ? (reqObj as BridgeExecuteRequest).traceId
      : "(none)";

  const url = new URL(req.url ?? "/", `http://127.0.0.1`);
  const queryMode = url.searchParams.get("mode")?.toLowerCase();
  let effectiveMode = MODE;
  if (queryMode === "success" || queryMode === "fail" || queryMode === "aborted" || queryMode === "random") {
    effectiveMode = queryMode;
  }

  bridgeLog(`request jobId=${jobId} traceId=${traceId} mode=${effectiveMode}`);

  if (DELAY_MS > 0) {
    await sleep(DELAY_MS);
  }

  let status: BridgeStatus;
  if (effectiveMode === "fail") status = "fail";
  else if (effectiveMode === "aborted") status = "aborted";
  else if (effectiveMode === "random") {
    status = Math.random() < SUCCESS_RATE ? "success" : "fail";
  } else {
    status = "success";
  }

  const out = responseForStatus(status);
  const msg = out.ok ? (out.message ?? "") : (out.message ?? "");
  bridgeLog(`response status=${out.ok ? out.status : "error"} message=${msg}`);

  res.statusCode = 200;
  res.setHeader("Content-Type", "application/json");
  res.end(JSON.stringify(out));
}

const server = createServer(async (req, res) => {
  try {
    const url = req.url ?? "/";
    if (req.method === "GET" && (url === "/" || url.startsWith("/health"))) {
      res.statusCode = 200;
      res.setHeader("Content-Type", "application/json");
      res.end(JSON.stringify({ ok: true, service: "bridge-dev-stub", port: PORT }));
      return;
    }

    if (req.method === "POST" && url.split("?")[0] === "/execute") {
      const bodyText = await readBody(req);
      await handleExecute(req, res, bodyText);
      return;
    }

    res.statusCode = 404;
    res.setHeader("Content-Type", "application/json");
    res.end(JSON.stringify({ ok: false, message: "Not found" }));
  } catch (e) {
    bridgeLog(`error ${e instanceof Error ? e.message : String(e)}`);
    res.statusCode = 500;
    res.setHeader("Content-Type", "application/json");
    res.end(JSON.stringify({ ok: false, message: "Internal bridge error" }));
  }
});

server.listen(PORT, "0.0.0.0", () => {
  bridgeLog(`listening on 0.0.0.0:${PORT} POST /execute (mode=${MODE} delayMs=${DELAY_MS} randomRate=${SUCCESS_RATE})`);
});

===== END FILE =====

===== FILE: apps/worker/src/services/executionHeartbeatService.ts =====
import type { SupabaseClient } from "@supabase/supabase-js";

/**
 * `RUNNING` 인 execution 의 `heartbeat_at` 을 갱신합니다.
 * (claim 시점에 이미 한 번 세팅된 뒤, 실행 중 주기적으로 호출)
 */
export async function touchExecutionHeartbeat(
  supabase: SupabaseClient,
  params: { executionId: string }
): Promise<void> {
  const now = new Date().toISOString();

  const { error } = await supabase
    .from("executions")
    .update({ heartbeat_at: now })
    .eq("id", params.executionId)
    .eq("status", "RUNNING");

  if (error) throw error;
}

/** `touchExecutionHeartbeat` 와 동일 — 이후 주기/시작 로깅 분리 시 확장 */
export const markExecutionRunningHeartbeat = touchExecutionHeartbeat;

===== END FILE =====

===== FILE: apps/worker/src/services/executionRecoveryService.ts =====
import type { SupabaseClient } from "@supabase/supabase-js";

import { workerConfig } from "../config/workerConfig";
import { createExecutionEventSafe } from "./executionEventService";

const RUNNING_STALE_SCAN_LIMIT = 200;

function isStaleRow(
  row: { heartbeat_at?: string | null; started_at?: string | null },
  staleMs: number
): boolean {
  if (row.heartbeat_at != null && String(row.heartbeat_at).trim() !== "") {
    const t = new Date(row.heartbeat_at).getTime();
    return Number.isFinite(t) && t < staleMs;
  }
  if (row.started_at != null && String(row.started_at).trim() !== "") {
    const t = new Date(row.started_at).getTime();
    return Number.isFinite(t) && t < staleMs;
  }
  return false;
}

/**
 * `RUNNING` 이지만 heartbeat(또는 구버전에서는 `started_at`)가 오래된 execution 을 `PENDING` 으로 되돌립니다.
 * - `retry_count` / `next_retry_at` 등은 변경하지 않음
 * - PostgREST 복합 OR 대신 소량 조회 후 일괄 업데이트
 */
export async function recoverStaleExecutions(
  supabase: SupabaseClient,
  params?: { staleThresholdMs?: number }
): Promise<{ id: string }[]> {
  const threshold = params?.staleThresholdMs ?? workerConfig.staleThresholdMs;
  const staleMs = Date.now() - threshold;

  const { data: rows, error } = await supabase
    .from("executions")
    .select("id, heartbeat_at, started_at")
    .eq("status", "RUNNING")
    .limit(RUNNING_STALE_SCAN_LIMIT);

  if (error) throw error;

  const list = (rows ?? []) as Array<{
    id: string;
    heartbeat_at?: string | null;
    started_at?: string | null;
  }>;

  const eligibleIds = list.filter((r) => isStaleRow(r, staleMs)).map((r) => r.id);

  if (eligibleIds.length === 0) return [];

  const { data: updated, error: upError } = await supabase
    .from("executions")
    .update({
      status: "PENDING",
      started_at: null,
      heartbeat_at: null,
    })
    .in("id", eligibleIds)
    .eq("status", "RUNNING")
    .select("id");

  if (upError) throw upError;

  const recovered = (updated ?? []) as { id: string }[];

  for (const row of recovered) {
    await createExecutionEventSafe(supabase, {
      executionId: row.id,
      attemptId: null,
      eventType: "EXECUTION_RECOVERED",
      eventStatus: "RECOVERED",
      message: "Stale RUNNING execution recovered to PENDING",
      metadata: {
        reason: "stale-heartbeat",
        staleThresholdMs: threshold,
      },
    });
  }

  return recovered;
}

===== END FILE =====

===== FILE: apps/worker/src/bridges/providerErrorCodes.ts =====
/**
 * provider HTTP 연동·bridge 계층에서 사용하는 표준 errorCode.
 * `executionErrorPolicyService` 의 RETRYABLE / NON_RETRYABLE 세트와 맞출 것.
 */
export const ProviderErrorCodes = {
  NETWORK_ERROR: "NETWORK_ERROR",
  TIMEOUT: "TIMEOUT",
  PROVIDER_BUSY: "PROVIDER_BUSY",
  RATE_LIMITED: "RATE_LIMITED",
  HTTP_400: "HTTP_400",
  HTTP_401: "HTTP_401",
  HTTP_403: "HTTP_403",
  HTTP_404: "HTTP_404",
  HTTP_409: "HTTP_409",
  HTTP_422: "HTTP_422",
  HTTP_429: "HTTP_429",
  HTTP_500: "HTTP_500",
  HTTP_502: "HTTP_502",
  HTTP_503: "HTTP_503",
  HTTP_504: "HTTP_504",
  INVALID_PROVIDER_RESPONSE: "INVALID_PROVIDER_RESPONSE",
  INVALID_PAYLOAD: "INVALID_PAYLOAD",
  INVALID_ACTION: "INVALID_ACTION",
  INVALID_PAGE_ROLE: "INVALID_PAGE_ROLE",
  MISSING_REQUIRED_FIELD: "MISSING_REQUIRED_FIELD",
  INVALID_FIELD_TYPE: "INVALID_FIELD_TYPE",
  EMPTY_TARGET_IDS: "EMPTY_TARGET_IDS",
  UNSUPPORTED_ACTION: "UNSUPPORTED_ACTION",
  CONFIG_ERROR: "CONFIG_ERROR",
  EXTENSION_UNAVAILABLE: "EXTENSION_UNAVAILABLE",
  TAB_NOT_FOUND: "TAB_NOT_FOUND",
  TAB_NOT_READY: "TAB_NOT_READY",
  TAB_STALE: "TAB_STALE",
  TAB_URL_CHANGED: "TAB_URL_CHANGED",
  TAB_REGISTRY_MISS: "TAB_REGISTRY_MISS",
  MULTIPLE_MATCHING_TABS: "MULTIPLE_MATCHING_TABS",
  CONTENT_RESPONSE_TIMEOUT: "CONTENT_RESPONSE_TIMEOUT",
  PAGE_CONTEXT_MISMATCH: "PAGE_CONTEXT_MISMATCH",
  FLOW_EXECUTION_FAILED: "FLOW_EXECUTION_FAILED",
  RUNTIME_STOPPED: "RUNTIME_STOPPED",
  TARGET_NOT_FOUND: "TARGET_NOT_FOUND",
  ROW_MATCH_WEAK: "ROW_MATCH_WEAK",
  DETAIL_PANEL_NOT_FOUND: "DETAIL_PANEL_NOT_FOUND",
  SUCCESS_CONDITION_NOT_MET: "SUCCESS_CONDITION_NOT_MET",
  LOGIN_REQUIRED: "LOGIN_REQUIRED",
  SESSION_EXPIRED: "SESSION_EXPIRED",
  ELEMENT_DISABLED: "ELEMENT_DISABLED",
  INVALID_ELEMENT: "INVALID_ELEMENT",
  UNKNOWN_ERROR: "UNKNOWN_ERROR",
} as const;

export type ProviderErrorCode = (typeof ProviderErrorCodes)[keyof typeof ProviderErrorCodes];

===== END FILE =====

===== FILE: apps/worker/src/bridges/baseExecutionBridge.ts =====
import type { BridgeExecuteParams } from "./bridgeTypes";

export type { BridgeExecuteParams };

/**
 * bridge 구현체 공통 반환 형식 — execution 파이프라인·jobs executor 가 동일하게 해석.
 * - `shouldStop`: 실행 중단(STOPPED) — 예: 워커 종료·원격 aborted
 * - `success`: 비즈니스 성공(SUCCESS)
 * - `!success && !shouldStop`: 실패(FAILED)
 *
 * provider HTTP 계약(요청/응답)은 `ProviderExecutionCommand` / `providerResponseTypes` 참고.
 */
export type BridgeExecuteResult = {
  success: boolean;
  data?: unknown;
  error?: string;
  /** 실패·중단 시 `executionErrorPolicyService` 분류에 사용 (선택) */
  errorCode?: string;
  shouldStop?: boolean;
};

/**
 * worker → 외부 실행기(extension RPC, HTTP bridge 등).
 */
export abstract class ExecutionBridge {
  abstract execute(params: BridgeExecuteParams): Promise<BridgeExecuteResult>;
}

===== END FILE =====

===== FILE: apps/worker/src/bridges/mockMyshopBridge.ts =====
import { interruptibleSleep } from "../sleep";
import type { WorkerConfig } from "../types";
import { ExecutionBridge, type BridgeExecuteResult } from "./baseExecutionBridge";
import type { BridgeExecuteParams } from "./bridgeTypes";
import { ProviderErrorCodes } from "./providerErrorCodes";

function metaPayload(params: BridgeExecuteParams): Record<string, unknown> {
  return {
    traceId: params.traceId,
    executionId: params.executionId,
    jobId: params.job?.id,
  };
}

/**
 * 외부 서버 없이 myshop executor 경로를 검증하기 위한 mock bridge.
 */
export class MockMyshopBridge extends ExecutionBridge {
  constructor(private readonly config: WorkerConfig) {
    super();
  }

  override async execute(params: BridgeExecuteParams): Promise<BridgeExecuteResult> {
    const payload = (params.payload ?? {}) as Record<string, unknown>;

    if (payload.shouldStop === true) {
      return {
        success: false,
        shouldStop: true,
        error: "Mock requested stop",
        errorCode: "RUNTIME_STOPPED",
        data: { reason: "mock-stop" },
      };
    }

    if (payload.forceTimeout === true) {
      return {
        success: false,
        error: "Mock timeout",
        errorCode: ProviderErrorCodes.TIMEOUT,
      };
    }

    if (payload.forceInvalidPayload === true) {
      return {
        success: false,
        error: "Mock invalid payload",
        errorCode: ProviderErrorCodes.INVALID_PAYLOAD,
      };
    }

    if (payload.forceInvalidProviderResponse === true) {
      return {
        success: false,
        error: "Mock invalid provider response",
        errorCode: ProviderErrorCodes.INVALID_PROVIDER_RESPONSE,
      };
    }

    if (params.shouldStop?.()) {
      return {
        success: false,
        shouldStop: true,
        error: "Mock bridge aborted before run",
        errorCode: "STOPPED",
      };
    }

    await interruptibleSleep(50, () => params.shouldStop?.() ?? false);
    if (params.shouldStop?.()) {
      return {
        success: false,
        shouldStop: true,
        error: "Mock bridge aborted during run",
        errorCode: "STOPPED",
      };
    }

    const mode = this.config.myshopMockResult;
    if (mode === "aborted") {
      return {
        success: false,
        shouldStop: true,
        error: "Mock bridge simulated abort",
        errorCode: "STOPPED",
      };
    }
    if (mode === "fail") {
      return {
        success: false,
        error: "Mock bridge simulated failure",
        errorCode: ProviderErrorCodes.UNKNOWN_ERROR,
        data: { ...metaPayload(params), mock: true, payload },
      };
    }
    return {
      success: true,
      data: {
        ...metaPayload(params),
        mock: true,
        payload,
        message: "Mock bridge simulated success",
      },
    };
  }
}

===== END FILE =====

===== FILE: apps/worker/src/bridges/myshopExecutionBridge.ts =====
import { workerConfig } from "../config/workerConfig";
import { buildProviderExecutionCommand } from "../services/providerPayloadBuilder";
import { sendProviderRequest } from "../services/providerRequestService";
import { normalizeProviderResponse } from "../services/providerResponseNormalizer";
import { ExecutionBridge, type BridgeExecuteResult } from "./baseExecutionBridge";
import type { BridgeExecuteParams } from "./bridgeTypes";
import { ProviderErrorCodes } from "./providerErrorCodes";
import { ProviderActionTypes } from "../types/providerActionTypes";

/**
 * `WORKER_MYSHOP_*` provider 로 표준 `ProviderExecutionCommand` 를 dispatch.
 * provider 본문은 `normalizeProviderResponse` 로 계약 해석 후 `BridgeExecuteResult` 로만 노출.
 */
export class MyshopExecutionBridge extends ExecutionBridge {
  override async execute(params: BridgeExecuteParams): Promise<BridgeExecuteResult> {
    const executionId = params.executionId ?? params.job?.id;
    if (!executionId) {
      return {
        success: false,
        error: "executionId (or job.id) is required",
        errorCode: ProviderErrorCodes.INVALID_PAYLOAD,
      };
    }

    const built = buildProviderExecutionCommand(params.payload);
    if (!built.ok) {
      return {
        success: false,
        error: built.error,
        errorCode: built.errorCode,
        data: built.field ? { invalidField: built.field } : undefined,
      };
    }

    const command = built.command;
    const isHealthcheck = command.action === ProviderActionTypes.HEALTHCHECK;
    const path = isHealthcheck ? workerConfig.myshopHealthcheckPath : workerConfig.myshopExecutePath;

    const response = await sendProviderRequest({
      supabase: params.supabase,
      executionId,
      attemptId: params.attemptId ?? null,
      path,
      method: "POST",
      body: {
        executionId,
        attemptId: params.attemptId ?? null,
        workerName: workerConfig.workerName,
        command,
      },
      providerEventContext: {
        action: command.action,
        pageRole: command.pageRole,
      },
    });

    if (!response.ok) {
      return {
        success: false,
        error: response.error,
        errorCode: response.errorCode,
        data: response.body,
      };
    }

    const normalized = normalizeProviderResponse(response.body);

    if (!normalized.ok) {
      return {
        success: false,
        error: normalized.message,
        errorCode: normalized.errorCode,
        data: normalized.raw,
      };
    }

    if (normalized.success === true) {
      return {
        success: true,
        data: normalized.data,
      };
    }

    if (normalized.shouldStop) {
      return {
        success: false,
        shouldStop: true,
        error: normalized.message,
        errorCode: normalized.errorCode,
        data: normalized.data,
      };
    }

    return {
      success: false,
      error: normalized.message,
      errorCode: normalized.errorCode,
      data: normalized.data,
    };
  }
}

===== END FILE =====

===== FILE: apps/worker/src/bridges/bridgeTypes.ts =====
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

===== END FILE =====

===== FILE: apps/worker/src/bridges/myshopBridgeClient.ts =====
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

===== END FILE =====

===== FILE: apps/worker/src/bridges/createBridges.ts =====
import type { WorkerConfig } from "../types";
import type { ExecutionBridge } from "./baseExecutionBridge";
import { MockMyshopBridge } from "./mockMyshopBridge";
import { MyshopHttpBridgeClient } from "./myshopBridgeClient";

export interface WorkerRuntimeBridges {
  myshop?: ExecutionBridge;
}

/**
 * 앱 시작 시 한 번 생성해 poll 루프에서 재사용합니다.
 */
export function createBridgesFromConfig(config: WorkerConfig): WorkerRuntimeBridges {
  const myshop: ExecutionBridge =
    config.myshopBridgeMode === "http"
      ? new MyshopHttpBridgeClient({
          baseUrl: config.bridgeBaseUrl ?? "",
          defaultTimeoutMs: config.bridgeTimeoutMs,
          apiKey: config.bridgeApiKey,
        })
      : new MockMyshopBridge(config);

  return { myshop };
}

===== END FILE =====

===== FILE: apps/worker/src/api/httpClient.ts =====
export interface ApiErrorBody {
  ok?: false;
  error?: {
    code?: string;
    message?: string;
  };
}

export class ApiHttpError extends Error {
  constructor(
    message: string,
    public readonly status: number,
    public readonly url: string,
    public readonly bodySnippet: string,
    public readonly apiCode?: string
  ) {
    super(message);
    this.name = "ApiHttpError";
  }
}

function parseJsonSafe(text: string): unknown {
  try {
    return JSON.parse(text) as unknown;
  } catch {
    return null;
  }
}

export async function fetchJson<T>(
  url: string,
  init: RequestInit & { method?: string } = {}
): Promise<T> {
  let res: Response;
  try {
    res = await fetch(url, {
      ...init,
      headers: {
        Accept: "application/json",
        ...(init.headers as Record<string, string>),
      },
    });
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    throw new ApiHttpError(`Network error: ${msg}`, 0, url, "");
  }

  const text = await res.text();
  if (!res.ok) {
    const parsed = parseJsonSafe(text) as ApiErrorBody | null;
    const apiCode = parsed?.error?.code;
    const apiMessage = parsed?.error?.message;
    const snippet = text.length > 500 ? `${text.slice(0, 500)}…` : text;
    const message =
      apiMessage ??
      (apiCode ? `${apiCode} (${res.status})` : `HTTP ${res.status} ${res.statusText}`);
    throw new ApiHttpError(message, res.status, url, snippet, apiCode);
  }

  if (text.trim() === "") {
    return undefined as T;
  }

  try {
    return JSON.parse(text) as T;
  } catch {
    throw new ApiHttpError(
      `Invalid JSON in response body`,
      res.status,
      url,
      text.length > 200 ? `${text.slice(0, 200)}…` : text
    );
  }
}

===== END FILE =====

===== FILE: apps/worker/src/api/jobsApi.ts =====
import { fetchJson } from "./httpClient";
import type { PullJobsResponse, ReplyJobItem } from "../types";

export interface JobsApi {
  pullJobs(params: { agentId: string; siteType?: string; limit: number }): Promise<ReplyJobItem[]>;
  startJob(jobId: string, body: { agentId: string; startedAt?: string }): Promise<void>;
  markJobSuccess(jobId: string, body: { agentId: string; finishedAt?: string }): Promise<void>;
  markJobFail(
    jobId: string,
    body: { agentId: string; finishedAt?: string; errorMessage: string }
  ): Promise<void>;
}

export function createJobsApi(baseUrl: string): JobsApi {
  const root = baseUrl.replace(/\/$/, "");

  return {
    async pullJobs(params) {
      const q = new URLSearchParams();
      q.set("agentId", params.agentId);
      if (params.siteType !== undefined && params.siteType !== "") {
        q.set("siteType", params.siteType);
      }
      q.set("limit", String(params.limit));
      const url = `${root}/jobs/pull?${q.toString()}`;
      const data = await fetchJson<PullJobsResponse>(url, { method: "GET" });
      if (!data || typeof data !== "object" || !Array.isArray(data.items)) {
        throw new Error("pull: unexpected response shape (expected { items: [] })");
      }
      return data.items;
    },

    async startJob(jobId, body) {
      const url = `${root}/jobs/${encodeURIComponent(jobId)}/start`;
      await fetchJson<unknown>(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
    },

    async markJobSuccess(jobId, body) {
      const url = `${root}/jobs/${encodeURIComponent(jobId)}/success`;
      await fetchJson<unknown>(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
    },

    async markJobFail(jobId, body) {
      const url = `${root}/jobs/${encodeURIComponent(jobId)}/fail`;
      await fetchJson<unknown>(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
    },
  };
}

===== END FILE =====

===== FILE: apps/api/src/modules/jobs/jobs.controller.ts =====
import type { IncomingMessage, ServerResponse } from "node:http";
import type { ReplyJobStatus } from "@customer-inquiry-automation/types";
import type { RouteContext } from "../../app/route-types";
import { sendJson } from "../../app/http-util";
import { sendError } from "../../common/errors";
import type {
  CreateReplyJobRequestDto,
  CreateReplyJobResponseDto,
  GetReplyJobResponseDto,
  JobAckResponseDto,
  JobExecutionFailRequestDto,
  JobExecutionSuccessRequestDto,
  JobStartRequestDto,
  PullReplyJobsResponseDto,
  ReplyJobItemDto,
} from "../../common/dto/job.dto";
import {
  isNonEmptyString,
  isUuid,
  parseOptionalIsoTimestamp,
  validateSiteTypeFormat,
  ValidationError,
} from "../../common/validators";
import type { ReplyJobRow } from "../inquiries/inquiries.repository";
import * as jobsRepo from "./jobs.repository";

const MAX_REPLY_TEXT = 100_000;
const MAX_REQUESTED_BY = 256;
const DEFAULT_JOBS_PULL_LIMIT = 20;
const MAX_JOBS_PULL_LIMIT = 100;
const MAX_JOB_ERROR_MESSAGE = 10_000;

function parseOptionalJsonObject(
  value: unknown,
  fieldName: string
): Record<string, unknown> | undefined {
  if (value === undefined) return undefined;
  if (value === null) return undefined;
  if (typeof value !== "object" || Array.isArray(value)) {
    throw new ValidationError(`${fieldName} must be a JSON object when provided`);
  }
  return value as Record<string, unknown>;
}

type JobMutationRepoResult = jobsRepo.StartJobResult | jobsRepo.FinishJobResult;

function respondJobMutation(res: ServerResponse, r: JobMutationRepoResult): boolean {
  if (r.outcome === "ok") return true;
  if (r.outcome === "not_found") {
    sendError(res, 404, "not_found", "No reply job found for the given id.");
    return false;
  }
  if (r.outcome === "forbidden_agent") {
    sendError(
      res,
      403,
      "forbidden_agent",
      "This job is assigned to a different agent; the provided agentId does not match target_agent_id."
    );
    return false;
  }
  sendError(
    res,
    409,
    "invalid_job_state",
    "The job is not in a state that allows this operation, or it has already finished."
  );
  return false;
}

function toIso(d: Date | null): string | null {
  if (d === null || d === undefined) return null;
  if (d instanceof Date && !Number.isNaN(d.getTime())) return d.toISOString();
  const t = new Date(String(d));
  return Number.isNaN(t.getTime()) ? null : t.toISOString();
}

function mapJob(row: ReplyJobRow): ReplyJobItemDto {
  return {
    id: row.id,
    inquiryId: row.inquiry_id,
    siteType: row.site_type,
    targetAgentId: row.target_agent_id,
    replyText: row.reply_text,
    status: row.status as ReplyJobStatus,
    queuedAt: toIso(row.queued_at) ?? "",
    startedAt: toIso(row.started_at),
    finishedAt: toIso(row.finished_at),
    retryCount: row.retry_count,
    errorMessage: row.error_message,
    createdAt: toIso(row.created_at) ?? "",
    updatedAt: toIso(row.updated_at) ?? "",
  };
}

export async function createSendJob(
  _req: IncomingMessage,
  res: ServerResponse,
  ctx: RouteContext
): Promise<void> {
  try {
    const inquiryId = (ctx.params.inquiryId ?? "").trim();
    if (!isUuid(inquiryId)) {
      sendError(res, 400, "validation_error", "inquiry id must be a valid UUID");
      return;
    }

    const body = ctx.body as CreateReplyJobRequestDto | null;
    if (!body || typeof body !== "object") {
      sendError(res, 400, "validation_error", "JSON body is required");
      return;
    }

    const replyText =
      typeof body.replyText === "string" ? body.replyText.trim() : String(body.replyText ?? "").trim();
    if (!isNonEmptyString(replyText) || replyText.length > MAX_REPLY_TEXT) {
      sendError(
        res,
        400,
        "validation_error",
        `replyText is required, non-empty, and at most ${MAX_REPLY_TEXT} characters`
      );
      return;
    }

    const requestedBy =
      typeof body.requestedBy === "string"
        ? body.requestedBy.trim()
        : String(body.requestedBy ?? "").trim();
    if (!isNonEmptyString(requestedBy) || requestedBy.length > MAX_REQUESTED_BY) {
      sendError(
        res,
        400,
        "validation_error",
        `requestedBy is required, non-empty, and at most ${MAX_REQUESTED_BY} characters`
      );
      return;
    }

    const result = await jobsRepo.runSendJobTransaction(inquiryId, replyText);
    if (result.outcome === "not_found") {
      sendError(res, 404, "not_found", `No inquiry found for id "${inquiryId}"`);
      return;
    }
    if (result.outcome === "no_agent") {
      sendError(
        res,
        409,
        "no_available_agent",
        "No online browser agent with a recent heartbeat is available for this inquiry's site_type."
      );
      return;
    }

    const payload: CreateReplyJobResponseDto = {
      job: mapJob(result.job),
      targetAgentId: result.targetAgentId,
    };
    sendJson(res, 201, payload);
  } catch (e) {
    console.error("[jobs.createSendJob]", e);
    sendError(res, 500, "internal_error", "An unexpected error occurred");
  }
}

export async function getJob(
  _req: IncomingMessage,
  res: ServerResponse,
  ctx: RouteContext
): Promise<void> {
  try {
    const id = (ctx.params.jobId ?? "").trim();
    if (!isUuid(id)) {
      sendError(res, 400, "validation_error", "job id must be a valid UUID");
      return;
    }

    const row = await jobsRepo.getJobById(id);
    if (!row) {
      sendError(res, 404, "not_found", `No reply job found for id "${id}"`);
      return;
    }

    const payload: GetReplyJobResponseDto = { job: mapJob(row) };
    sendJson(res, 200, payload);
  } catch (e) {
    console.error("[jobs.getJob]", e);
    sendError(res, 500, "internal_error", "An unexpected error occurred");
  }
}

export async function pullJobs(
  _req: IncomingMessage,
  res: ServerResponse,
  ctx: RouteContext
): Promise<void> {
  try {
    const agentId = (ctx.searchParams.get("agentId") ?? "").trim();
    if (!isNonEmptyString(agentId)) {
      sendError(res, 400, "validation_error", "agentId query parameter is required and must be non-empty");
      return;
    }

    const siteTypeRaw = ctx.searchParams.get("siteType");
    let siteType: string | null = null;
    if (siteTypeRaw !== null && siteTypeRaw.trim() !== "") {
      const st = siteTypeRaw.trim();
      if (!validateSiteTypeFormat(st)) {
        sendError(res, 400, "validation_error", "siteType must match the allowed site_type format");
        return;
      }
      siteType = st;
    }

    let limit = DEFAULT_JOBS_PULL_LIMIT;
    const limitRaw = ctx.searchParams.get("limit");
    if (limitRaw !== null && limitRaw.trim() !== "") {
      const n = Number.parseInt(limitRaw.trim(), 10);
      if (!Number.isInteger(n) || n < 1 || n > MAX_JOBS_PULL_LIMIT) {
        sendError(
          res,
          400,
          "validation_error",
          `limit must be an integer between 1 and ${MAX_JOBS_PULL_LIMIT} when provided`
        );
        return;
      }
      limit = n;
    }

    const rows = await jobsRepo.pullQueuedJobsForAgent({ agentId, siteType, limit });
    const payload: PullReplyJobsResponseDto = { items: rows.map(mapJob) };
    sendJson(res, 200, payload);
  } catch (e) {
    console.error("[jobs.pullJobs]", e);
    sendError(res, 500, "internal_error", "An unexpected error occurred");
  }
}

export async function startJob(
  _req: IncomingMessage,
  res: ServerResponse,
  ctx: RouteContext
): Promise<void> {
  try {
    const jobId = (ctx.params.jobId ?? "").trim();
    if (!isUuid(jobId)) {
      sendError(res, 400, "validation_error", "job id must be a valid UUID");
      return;
    }

    const body = ctx.body as JobStartRequestDto | null;
    if (!body || typeof body !== "object") {
      sendError(res, 400, "validation_error", "JSON body is required");
      return;
    }

    const agentId =
      typeof body.agentId === "string" ? body.agentId.trim() : String(body.agentId ?? "").trim();
    if (!isNonEmptyString(agentId)) {
      sendError(res, 400, "validation_error", "agentId is required and must be non-empty");
      return;
    }

    let startedAt: Date | null;
    try {
      startedAt = parseOptionalIsoTimestamp(body.startedAt, "startedAt");
    } catch (err) {
      if (err instanceof ValidationError) {
        sendError(res, 400, "validation_error", err.message);
        return;
      }
      throw err;
    }

    const result = await jobsRepo.startJobTransaction(jobId, agentId, startedAt);
    if (!respondJobMutation(res, result)) return;

    const payload: JobAckResponseDto = { ok: true };
    sendJson(res, 200, payload);
  } catch (e) {
    console.error("[jobs.startJob]", e);
    sendError(res, 500, "internal_error", "An unexpected error occurred");
  }
}

export async function successJob(
  _req: IncomingMessage,
  res: ServerResponse,
  ctx: RouteContext
): Promise<void> {
  try {
    const jobId = (ctx.params.jobId ?? "").trim();
    if (!isUuid(jobId)) {
      sendError(res, 400, "validation_error", "job id must be a valid UUID");
      return;
    }

    const body = ctx.body as JobExecutionSuccessRequestDto | null;
    if (!body || typeof body !== "object") {
      sendError(res, 400, "validation_error", "JSON body is required");
      return;
    }

    const agentId =
      typeof body.agentId === "string" ? body.agentId.trim() : String(body.agentId ?? "").trim();
    if (!isNonEmptyString(agentId)) {
      sendError(res, 400, "validation_error", "agentId is required and must be non-empty");
      return;
    }

    let finishedAt: Date | null;
    try {
      finishedAt = parseOptionalIsoTimestamp(body.finishedAt, "finishedAt");
      parseOptionalJsonObject(body.resultPayload, "resultPayload");
    } catch (err) {
      if (err instanceof ValidationError) {
        sendError(res, 400, "validation_error", err.message);
        return;
      }
      throw err;
    }

    const result = await jobsRepo.markJobSucceededTransaction(jobId, agentId, finishedAt);
    if (!respondJobMutation(res, result)) return;

    const payload: JobAckResponseDto = { ok: true };
    sendJson(res, 200, payload);
  } catch (e) {
    console.error("[jobs.successJob]", e);
    sendError(res, 500, "internal_error", "An unexpected error occurred");
  }
}

export async function failJob(
  _req: IncomingMessage,
  res: ServerResponse,
  ctx: RouteContext
): Promise<void> {
  try {
    const jobId = (ctx.params.jobId ?? "").trim();
    if (!isUuid(jobId)) {
      sendError(res, 400, "validation_error", "job id must be a valid UUID");
      return;
    }

    const body = ctx.body as JobExecutionFailRequestDto | null;
    if (!body || typeof body !== "object") {
      sendError(res, 400, "validation_error", "JSON body is required");
      return;
    }

    const agentId =
      typeof body.agentId === "string" ? body.agentId.trim() : String(body.agentId ?? "").trim();
    if (!isNonEmptyString(agentId)) {
      sendError(res, 400, "validation_error", "agentId is required and must be non-empty");
      return;
    }

    const errorMessage =
      typeof body.errorMessage === "string"
        ? body.errorMessage.trim()
        : String(body.errorMessage ?? "").trim();
    if (!isNonEmptyString(errorMessage) || errorMessage.length > MAX_JOB_ERROR_MESSAGE) {
      sendError(
        res,
        400,
        "validation_error",
        `errorMessage is required, non-empty, and at most ${MAX_JOB_ERROR_MESSAGE} characters`
      );
      return;
    }

    let finishedAt: Date | null;
    try {
      finishedAt = parseOptionalIsoTimestamp(body.finishedAt, "finishedAt");
      parseOptionalJsonObject(body.errorPayload, "errorPayload");
    } catch (err) {
      if (err instanceof ValidationError) {
        sendError(res, 400, "validation_error", err.message);
        return;
      }
      throw err;
    }

    const result = await jobsRepo.markJobFailedTransaction(jobId, agentId, finishedAt, errorMessage);
    if (!respondJobMutation(res, result)) return;

    const payload: JobAckResponseDto = { ok: true };
    sendJson(res, 200, payload);
  } catch (e) {
    console.error("[jobs.failJob]", e);
    sendError(res, 500, "internal_error", "An unexpected error occurred");
  }
}

===== END FILE =====

===== FILE: apps/api/src/modules/jobs/jobs.repository.ts =====
import type { PoolClient } from "pg";
import { getPool, query } from "../../db/pg";
import type { ReplyJobRow } from "../inquiries/inquiries.repository";

export interface InquiryForSendRow {
  id: string;
  site_type: string;
}

export interface CreateReplyJobInput {
  inquiryId: string;
  siteType: string;
  targetAgentId: string;
  replyText: string;
}

export async function findInquiryForSend(
  client: PoolClient,
  inquiryId: string
): Promise<InquiryForSendRow | null> {
  const result = await client.query<InquiryForSendRow>(
    `SELECT id, site_type
       FROM inquiries
      WHERE id = $1::uuid
      FOR UPDATE`,
    [inquiryId]
  );
  return result.rows[0] ?? null;
}

/**
 * 동일 `site_type` 에서 `online` + `last_seen_at` 이 있는 에이전트 중
 * 가장 최근 heartbeat 순으로 1명.
 */
export async function selectTargetAgentBySiteType(
  client: PoolClient,
  siteType: string
): Promise<string | null> {
  const result = await client.query<{ agent_id: string }>(
    `SELECT agent_id
       FROM browser_agents
      WHERE site_type = $1
        AND status = 'online'
        AND last_seen_at IS NOT NULL
      ORDER BY last_seen_at DESC, updated_at DESC, created_at DESC
      LIMIT 1`,
    [siteType]
  );
  return result.rows[0]?.agent_id ?? null;
}

export async function createReplyJob(
  client: PoolClient,
  input: CreateReplyJobInput
): Promise<ReplyJobRow> {
  const result = await client.query<ReplyJobRow>(
    `INSERT INTO reply_jobs (
        inquiry_id, site_type, target_agent_id, reply_text, status,
        queued_at, retry_count, created_at, updated_at
      ) VALUES (
        $1::uuid, $2, $3, $4, 'queued',
        now(), 0, now(), now()
      )
      RETURNING id, inquiry_id, site_type, target_agent_id, reply_text, status,
                queued_at, started_at, finished_at, retry_count, error_message,
                created_at, updated_at`,
    [input.inquiryId, input.siteType, input.targetAgentId, input.replyText]
  );
  const row = result.rows[0];
  if (!row) {
    throw new Error("createReplyJob: empty RETURNING");
  }
  return row;
}

export async function markInquiryQueued(client: PoolClient, inquiryId: string): Promise<void> {
  await client.query(
    `UPDATE inquiries
        SET status = 'queued', updated_at = now()
      WHERE id = $1::uuid`,
    [inquiryId]
  );
}

export type SendJobTransactionResult =
  | { outcome: "not_found" }
  | { outcome: "no_agent" }
  | { outcome: "ok"; job: ReplyJobRow; targetAgentId: string };

/**
 * send: 문의 잠금 → 에이전트 선정 → `reply_jobs` insert → `inquiries` 를 `queued`.
 */
export async function runSendJobTransaction(
  inquiryId: string,
  replyText: string
): Promise<SendJobTransactionResult> {
  const pool = getPool();
  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    const inquiry = await findInquiryForSend(client, inquiryId);
    if (!inquiry) {
      await client.query("ROLLBACK");
      return { outcome: "not_found" };
    }

    const targetAgentId = await selectTargetAgentBySiteType(client, inquiry.site_type);
    if (!targetAgentId) {
      await client.query("ROLLBACK");
      return { outcome: "no_agent" };
    }

    const job = await createReplyJob(client, {
      inquiryId,
      siteType: inquiry.site_type,
      targetAgentId,
      replyText,
    });
    await markInquiryQueued(client, inquiryId);

    await client.query("COMMIT");
    return { outcome: "ok", job, targetAgentId };
  } catch (e) {
    try {
      await client.query("ROLLBACK");
    } catch {
      /* ignore */
    }
    throw e;
  } finally {
    client.release();
  }
}

const JOB_RETURNING = `id, inquiry_id, site_type, target_agent_id, reply_text, status,
                queued_at, started_at, finished_at, retry_count, error_message,
                created_at, updated_at`;

export async function getJobById(jobId: string): Promise<ReplyJobRow | null> {
  const result = await query<ReplyJobRow>(
    `SELECT ${JOB_RETURNING}
       FROM reply_jobs
      WHERE id = $1::uuid
      LIMIT 1`,
    [jobId]
  );
  return result.rows[0] ?? null;
}

export interface PullQueuedJobsInput {
  agentId: string;
  siteType: string | null;
  limit: number;
}

/** `queued` 만 조회, 상태 변경 없음 */
export async function pullQueuedJobsForAgent(input: PullQueuedJobsInput): Promise<ReplyJobRow[]> {
  const result = await query<ReplyJobRow>(
    `SELECT ${JOB_RETURNING}
       FROM reply_jobs
      WHERE target_agent_id = $1
        AND status = 'queued'
        AND ($2::text IS NULL OR site_type = $2)
      ORDER BY queued_at ASC, created_at ASC
      LIMIT $3`,
    [input.agentId, input.siteType, input.limit]
  );
  return result.rows;
}

export type JobGuardResult =
  | { outcome: "not_found" }
  | { outcome: "forbidden_agent" }
  | { outcome: "invalid_job_state" };

function guardStart(job: ReplyJobRow, agentId: string): JobGuardResult | null {
  if (job.status === "succeeded" || job.status === "failed") {
    return { outcome: "invalid_job_state" };
  }
  if (job.target_agent_id !== agentId) {
    return { outcome: "forbidden_agent" };
  }
  if (job.status !== "queued") {
    return { outcome: "invalid_job_state" };
  }
  return null;
}

function guardFinish(job: ReplyJobRow, agentId: string): JobGuardResult | null {
  if (job.status === "succeeded" || job.status === "failed") {
    return { outcome: "invalid_job_state" };
  }
  if (job.target_agent_id !== agentId) {
    return { outcome: "forbidden_agent" };
  }
  if (job.status !== "executing") {
    return { outcome: "invalid_job_state" };
  }
  return null;
}

export type StartJobResult = JobGuardResult | { outcome: "ok"; job: ReplyJobRow };

export async function startJobTransaction(
  jobId: string,
  agentId: string,
  startedAt: Date | null
): Promise<StartJobResult> {
  const pool = getPool();
  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    const locked = await client.query<ReplyJobRow>(
      `SELECT ${JOB_RETURNING}
         FROM reply_jobs
        WHERE id = $1::uuid
        FOR UPDATE`,
      [jobId]
    );
    const job = locked.rows[0];
    if (!job) {
      await client.query("ROLLBACK");
      return { outcome: "not_found" };
    }

    const guard = guardStart(job, agentId);
    if (guard) {
      await client.query("ROLLBACK");
      return guard;
    }

    const upd = await client.query<ReplyJobRow>(
      `UPDATE reply_jobs
          SET status = 'executing',
              started_at = COALESCE($2::timestamptz, now()),
              updated_at = now()
        WHERE id = $1::uuid
          AND target_agent_id = $3
          AND status = 'queued'
        RETURNING ${JOB_RETURNING}`,
      [jobId, startedAt, agentId]
    );
    const row = upd.rows[0];
    if (!row) {
      await client.query("ROLLBACK");
      return { outcome: "invalid_job_state" };
    }

    await client.query(
      `UPDATE inquiries
          SET status = 'sending', updated_at = now()
        WHERE id = $1::uuid`,
      [row.inquiry_id]
    );

    await client.query("COMMIT");
    return { outcome: "ok", job: row };
  } catch (e) {
    try {
      await client.query("ROLLBACK");
    } catch {
      /* ignore */
    }
    throw e;
  } finally {
    client.release();
  }
}

export type FinishJobResult = JobGuardResult | { outcome: "ok"; job: ReplyJobRow };

export async function markJobSucceededTransaction(
  jobId: string,
  agentId: string,
  finishedAt: Date | null
): Promise<FinishJobResult> {
  const pool = getPool();
  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    const locked = await client.query<ReplyJobRow>(
      `SELECT ${JOB_RETURNING}
         FROM reply_jobs
        WHERE id = $1::uuid
        FOR UPDATE`,
      [jobId]
    );
    const job = locked.rows[0];
    if (!job) {
      await client.query("ROLLBACK");
      return { outcome: "not_found" };
    }

    const guard = guardFinish(job, agentId);
    if (guard) {
      await client.query("ROLLBACK");
      return guard;
    }

    const upd = await client.query<ReplyJobRow>(
      `UPDATE reply_jobs
          SET status = 'succeeded',
              finished_at = COALESCE($2::timestamptz, now()),
              updated_at = now()
        WHERE id = $1::uuid
          AND target_agent_id = $3
          AND status = 'executing'
        RETURNING ${JOB_RETURNING}`,
      [jobId, finishedAt, agentId]
    );
    const row = upd.rows[0];
    if (!row) {
      await client.query("ROLLBACK");
      return { outcome: "invalid_job_state" };
    }

    await client.query(
      `UPDATE inquiries
          SET status = 'sent', updated_at = now()
        WHERE id = $1::uuid`,
      [row.inquiry_id]
    );

    await client.query("COMMIT");
    return { outcome: "ok", job: row };
  } catch (e) {
    try {
      await client.query("ROLLBACK");
    } catch {
      /* ignore */
    }
    throw e;
  } finally {
    client.release();
  }
}

export async function markJobFailedTransaction(
  jobId: string,
  agentId: string,
  finishedAt: Date | null,
  errorMessage: string
): Promise<FinishJobResult> {
  const pool = getPool();
  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    const locked = await client.query<ReplyJobRow>(
      `SELECT ${JOB_RETURNING}
         FROM reply_jobs
        WHERE id = $1::uuid
        FOR UPDATE`,
      [jobId]
    );
    const job = locked.rows[0];
    if (!job) {
      await client.query("ROLLBACK");
      return { outcome: "not_found" };
    }

    const guard = guardFinish(job, agentId);
    if (guard) {
      await client.query("ROLLBACK");
      return guard;
    }

    const upd = await client.query<ReplyJobRow>(
      `UPDATE reply_jobs
          SET status = 'failed',
              finished_at = COALESCE($2::timestamptz, now()),
              error_message = $4,
              updated_at = now()
        WHERE id = $1::uuid
          AND target_agent_id = $3
          AND status = 'executing'
        RETURNING ${JOB_RETURNING}`,
      [jobId, finishedAt, agentId, errorMessage]
    );
    const row = upd.rows[0];
    if (!row) {
      await client.query("ROLLBACK");
      return { outcome: "invalid_job_state" };
    }

    await client.query(
      `UPDATE inquiries
          SET status = 'failed', updated_at = now()
        WHERE id = $1::uuid`,
      [row.inquiry_id]
    );

    await client.query("COMMIT");
    return { outcome: "ok", job: row };
  } catch (e) {
    try {
      await client.query("ROLLBACK");
    } catch {
      /* ignore */
    }
    throw e;
  } finally {
    client.release();
  }
}

===== END FILE =====

===== FILE: apps/api/src/modules/jobs/jobs.routes.ts =====
import type { IncomingMessage, ServerResponse } from "node:http";
import type { RouteContext, RouteDef } from "../../app/route-types";
import * as jobsController from "./jobs.controller";

function matchInquirySend(pathname: string): Record<string, string> | null {
  const m = /^\/inquiries\/([^/]+)\/send$/.exec(pathname);
  if (!m) return null;
  return { inquiryId: m[1] };
}

function matchJobGet(pathname: string): Record<string, string> | null {
  const m = /^\/jobs\/([^/]+)$/.exec(pathname);
  if (!m || m[1] === "pull") return null;
  return { jobId: m[1] };
}

const pullRoute: RouteDef = {
  method: "GET",
  match: (pathname) => (pathname === "/jobs/pull" ? {} : null),
  handler: jobsController.pullJobs,
};

const sendRoute: RouteDef = {
  method: "POST",
  match: matchInquirySend,
  handler: jobsController.createSendJob,
};

const getJobRoute: RouteDef = {
  method: "GET",
  match: matchJobGet,
  handler: jobsController.getJob,
};

function jobActionHandler(
  req: IncomingMessage,
  res: ServerResponse,
  ctx: RouteContext
): void {
  const action = ctx.params.jobAction;
  if (action === "start") jobsController.startJob(req, res, ctx);
  else if (action === "success") jobsController.successJob(req, res, ctx);
  else if (action === "fail") jobsController.failJob(req, res, ctx);
}

const jobMutationRoute: RouteDef = {
  method: "POST",
  match: (pathname) => {
    const m = /^\/jobs\/([^/]+)\/(start|success|fail)$/.exec(pathname);
    if (!m) return null;
    return { jobId: m[1], jobAction: m[2] };
  },
  handler: jobActionHandler,
};

/** 순서: pull → POST send(문의) → GET job 단건 → POST job 액션 */
export const jobsRouteDefs: RouteDef[] = [
  pullRoute,
  sendRoute,
  getJobRoute,
  jobMutationRoute,
];

===== END FILE =====

===== FILE: apps/extension/src/background/bridge/bridgeClient.ts =====
import { BridgeConnection } from "./bridgeConnection.js";
import { handleExecuteCommand } from "./handleExecute.js";

const K = {
  wsUrl: "bridgeWsUrl",
  agentId: "agentId",
  token: "bridgeToken",
} as const;

export function startBridgeClient(): void {
  chrome.storage.local.get([K.wsUrl, K.agentId, K.token], async (r) => {
    const wsUrl = (r[K.wsUrl] as string | undefined) || "ws://127.0.0.1:3020/ws";
    const agentId = (r[K.agentId] as string | undefined)?.trim() || "";
    const token = (r[K.token] as string | undefined)?.trim() || undefined;

    if (!agentId) {
      console.error(
        "[extension-bridge] agentId missing — chrome.storage.local.set({ agentId: '<uuid>' })"
      );
      return;
    }

    const conn = new BridgeConnection({
      wsUrl,
      agentId,
      token,
      onExecute: handleExecuteCommand,
    });
    try {
      await conn.connect();
      console.info("[extension-bridge] connected", wsUrl, "agentId=", agentId);
    } catch (e) {
      console.error("[extension-bridge] connect failed", e);
    }
  });
}

===== END FILE =====

===== FILE: apps/extension/src/background/bridge/bridgeConnection.ts =====
import type { WsExecuteCommand } from "../ws/messageTypes.js";

export interface BridgeConnectionOptions {
  wsUrl: string;
  agentId: string;
  token?: string;
  onExecute: (msg: WsExecuteCommand, reply: (m: Record<string, unknown>) => void) => Promise<void>;
}

const HEARTBEAT_MS = 25_000;

export class BridgeConnection {
  private ws: WebSocket | null = null;
  private heartbeatTimer: number | undefined;

  constructor(private readonly opts: BridgeConnectionOptions) {}

  private send(obj: Record<string, unknown>): void {
    if (this.ws?.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(obj));
    }
  }

  async connect(): Promise<void> {
    return new Promise((resolve, reject) => {
      const socket = new WebSocket(this.opts.wsUrl);
      this.ws = socket;

      socket.addEventListener("open", () => {
        this.send({
          type: "register",
          agentId: this.opts.agentId,
          ...(this.opts.token ? { token: this.opts.token } : {}),
        });
        this.heartbeatTimer = globalThis.setInterval(() => {
          this.send({ type: "heartbeat", agentId: this.opts.agentId });
        }, HEARTBEAT_MS) as unknown as number;
        resolve();
      });

      socket.addEventListener("error", () => {
        reject(new Error("WebSocket error"));
      });

      socket.addEventListener("message", async (ev) => {
        let data: unknown;
        try {
          data = JSON.parse(String(ev.data));
        } catch {
          return;
        }
        if (!data || typeof data !== "object") return;
        const m = data as Record<string, unknown>;
        if (m.type === "execute") {
          const cmd = m as unknown as WsExecuteCommand;
          await this.opts.onExecute(cmd, (replyMsg) => this.send(replyMsg));
        }
      });

      socket.addEventListener("close", () => {
        if (this.heartbeatTimer) globalThis.clearInterval(this.heartbeatTimer);
        this.heartbeatTimer = undefined;
        this.ws = null;
      });
    });
  }
}

===== END FILE =====

===== FILE: apps/extension/src/background/bridge/handleExecute.ts =====
import type { WsExecuteCommand } from "../ws/messageTypes.js";
import { runSiteExecute } from "../executors/executorRegistry.js";

export async function handleExecuteCommand(
  msg: WsExecuteCommand,
  reply: (m: Record<string, unknown>) => void
): Promise<void> {
  try {
    const r = await runSiteExecute(msg.siteType, msg.payload);
    reply({
      type: "execute_result",
      requestId: msg.requestId,
      ok: true,
      status: r.status,
      message: r.message,
      ...(r.metadata ? { metadata: r.metadata } : {}),
    });
  } catch (e) {
    reply({
      type: "execute_error",
      requestId: msg.requestId,
      ok: false,
      message: e instanceof Error ? e.message : String(e),
    });
  }
}

===== END FILE =====

===== FILE: apps/extension/src/background/executors/myshopExecuteTask.ts =====
import type { BridgeStatus } from "../ws/messageTypes.js";
import type { ExecuteFlowOptions, FlowRunResult, FlowStep } from "./flowExecutor.js";
import { buildMyshopFlow, type MyshopFlowProfile } from "./myshopFlow.js";
import type { MyshopRunFlowMessage } from "./tabFlowMessages.js";

type RunFlowResponse =
  | { ok: true; result: FlowRunResult }
  | { ok: false; error: string };

const MYSHOP_URL_PATTERNS = [
  "*://*.naver.com/*",
  "*://sell.smartstore.naver.com/*",
  "*://smartstore.naver.com/*",
  "*://127.0.0.1/*",
  "*://localhost/*",
];

async function pickMyshopTab(): Promise<chrome.tabs.Tab | undefined> {
  for (const pattern of MYSHOP_URL_PATTERNS) {
    const tabs = await chrome.tabs.query({ url: pattern });
    if (tabs[0]?.id != null) return tabs[0];
  }
  const active = await chrome.tabs.query({ active: true, currentWindow: true });
  const t = active[0];
  if (t?.id != null && /naver\.com|smartstore|127\.0\.0\.1|localhost/i.test(t.url ?? "")) {
    return t;
  }
  return undefined;
}

async function ensureFlowScript(tabId: number): Promise<void> {
  await chrome.scripting.executeScript({
    target: { tabId },
    files: ["dist/content/myshopContent.js"],
  });
}

async function runFlowInTab(
  tabId: number,
  flow: FlowStep[],
  options: ExecuteFlowOptions
): Promise<FlowRunResult> {
  await ensureFlowScript(tabId);
  const msg: MyshopRunFlowMessage = { type: "MYSHOP_RUN_FLOW", flow, options };
  const raw = await chrome.tabs.sendMessage(tabId, msg);

  const res = raw as RunFlowResponse;
  if (!res || typeof res !== "object") {
    return { success: false, message: "Invalid response from content script" };
  }
  if (!("ok" in res)) {
    return { success: false, message: "Malformed content script response" };
  }
  if (!res.ok) {
    return { success: false, message: res.error ?? "Content script error" };
  }
  return res.result;
}

function mapFlowResultToBridge(r: FlowRunResult): { status: BridgeStatus; message?: string } {
  if (r.success) {
    return { status: "success", message: r.message ?? "myshop flow ok" };
  }
  if ("aborted" in r && r.aborted) {
    return { status: "aborted", message: r.message ?? "aborted" };
  }
  const failed = "failedStep" in r ? r.failedStep : undefined;
  const msg = [r.message, failed ? `(at ${failed})` : ""].filter(Boolean).join(" ");
  return { status: "fail", message: msg || "myshop flow failed" };
}

/**
 * myshop 자동화 — 탭 문서에서 selector flow 실행.
 * 테스트: `payload['x-test-outcome']` = success | fail | aborted (mock)
 * `payload.flowProfile` = `demo` | `naver` (기본 naver)
 */
export async function runMyshopExecuteTask(
  payload?: Record<string, unknown>
): Promise<{ status: BridgeStatus; message?: string }> {
  const rawOutcome = payload?.["x-test-outcome"];
  if (rawOutcome === "fail" || rawOutcome === "aborted" || rawOutcome === "success") {
    await new Promise<void>((r) => setTimeout(r, 200));
    if (rawOutcome === "fail") {
      return { status: "fail", message: "Simulated extension failure" };
    }
    if (rawOutcome === "aborted") {
      return { status: "aborted", message: "Simulated extension abort" };
    }
    return { status: "success", message: "Simulated extension success" };
  }

  if (payload?.shouldAbort === true) {
    return { status: "aborted", message: "aborted before execution (shouldAbort)" };
  }

  const profile: MyshopFlowProfile =
    payload?.flowProfile === "demo" || payload?.demo === true ? "demo" : "naver";

  if (profile === "naver") {
    const loginId = String(payload?.loginId ?? payload?.id ?? "").trim();
    const loginPassword = String(payload?.loginPassword ?? payload?.password ?? "").trim();
    if (!loginId || !loginPassword) {
      return {
        status: "fail",
        message:
          "naver flow requires payload.loginId (or id) and loginPassword (or password); use flowProfile=demo for selector demo without secrets",
      };
    }
  }

  const tab = await pickMyshopTab();
  if (!tab?.id) {
    return {
      status: "fail",
      message:
        "No target tab: open Naver/Smartstore seller or a local test page (127.0.0.1) in a browser tab",
    };
  }

  const flow = buildMyshopFlow(payload, profile);

  const options: ExecuteFlowOptions = {
    defaultWaitMs:
      typeof payload?.flowDefaultWaitMs === "number" ? payload.flowDefaultWaitMs : undefined,
    flowTimeoutMs:
      typeof payload?.flowTimeoutMs === "number" ? payload.flowTimeoutMs : 30_000,
    stepRetries: typeof payload?.flowStepRetries === "number" ? payload.flowStepRetries : 3,
    stepRetryDelayMs:
      typeof payload?.flowStepRetryDelayMs === "number" ? payload.flowStepRetryDelayMs : 500,
    abortDeadlineMs:
      typeof payload?.flowAbortDeadlineMs === "number" ? payload.flowAbortDeadlineMs : undefined,
  };

  try {
    const result = await runFlowInTab(tab.id, flow, options);
    return mapFlowResultToBridge(result);
  } catch (e) {
    const message = e instanceof Error ? e.message : String(e);
    return { status: "fail", message: `myshop execute: ${message}` };
  }
}

===== END FILE =====

