import { createJobsApi } from "./api/jobsApi";
import { createBridgesFromConfig } from "./bridges/createBridges";
import { loadConfig } from "./config";
import { validateWorkerConfig, workerConfig } from "./config/workerConfig";
import { startHealthServer } from "./health/healthServer";
import {
  markExecutionLoopActive,
  markPollingLoopActive,
  markShutdown,
} from "./health/healthState";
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
  markShutdown();
  if (executionPollTimer) {
    clearInterval(executionPollTimer);
    executionPollTimer = undefined;
  }
  log("WORKER", `shutdown requested (${signal}), finishing current step…`);
}

async function main(): Promise<void> {
  startHealthServer();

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
    markExecutionLoopActive();
  } else {
    log(
      "WORKER",
      "execution pipeline disabled (set WORKER_SUPABASE_URL and WORKER_SUPABASE_KEY to enable)"
    );
  }

  process.once("SIGINT", () => requestShutdown("SIGINT"));
  process.once("SIGTERM", () => requestShutdown("SIGTERM"));

  const shouldStop = (): boolean => shuttingDown;

  markPollingLoopActive();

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
