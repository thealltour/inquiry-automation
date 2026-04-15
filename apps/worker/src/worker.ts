import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { ExecutionBridge } from "./bridges/baseExecutionBridge";
import type { WorkerRuntimeBridges } from "./bridges/createBridges";
import { log } from "./logger";
import { resolveBridge, resolveMyshopExecutionMode } from "./services/bridgeResolver";
import { claimExecution } from "./services/executionClaimService";
import { createExecutionEventSafe } from "./services/executionEventService";
import {
  completeExecutionAttempt,
  createExecutionAttempt,
  releaseExecutionClaimToPending,
} from "./services/executionAttemptService";
import { workerConfig } from "./config/workerConfig";
import { touchExecutionHeartbeat } from "./services/executionHeartbeatService";
import { recoverStaleExecutions } from "./services/executionRecoveryService";
import { getNextPendingExecution } from "./services/executionQueryService";
import {
  classifyBridgeFailure,
  classifyThrownError,
} from "./services/executionErrorPolicyService";
import { updateExecutionResult } from "./services/executionResultService";
import {
  getNextRetryAt,
  scheduleExecutionRetry,
  shouldRetryExecution,
} from "./services/executionRetryService";
import type { WorkerConfig } from "./types";
import type { ExecutionAttemptRow, ExecutionRow } from "./types/jobTypes";
import { createTraceId } from "./utils/createTraceId";
import { logExecution } from "./utils/executionLogger";

export interface ExecutionWorkerContext {
  config: WorkerConfig;
  bridges: WorkerRuntimeBridges;
  supabase: SupabaseClient;
}

function toPayloadRecord(payload: unknown): Record<string, unknown> {
  if (payload && typeof payload === "object" && !Array.isArray(payload)) {
    return payload as Record<string, unknown>;
  }
  return {};
}

function attemptLogFields(attempt: ExecutionAttemptRow): { attemptId: string; attemptNo: number } {
  return { attemptId: attempt.id, attemptNo: attempt.attempt_no };
}

/**
 * RUNNING 상태 execution 1건에 대해 bridge 실행 후 DB·구조화 로그 반영.
 * 시도마다 `execution_attempts` 행을 만들고, 종료 시 항상 해당 attempt 를 SUCCESS/FAILED/STOPPED 로 닫음.
 * 재시도 예정이어도 현재 attempt 는 FAILED 로 기록한 뒤 executions 만 PENDING 으로 스케줄.
 */
export async function processExecution(
  ctx: ExecutionWorkerContext,
  execution: ExecutionRow,
  bridge: ExecutionBridge
): Promise<void> {
  const id = execution.id;
  const currentRetryCount = execution.retry_count ?? 0;
  const maxRetryCount = execution.max_retry_count ?? undefined;

  let attempt: ExecutionAttemptRow;
  try {
    attempt = await createExecutionAttempt(ctx.supabase, {
      executionId: id,
      workerName: ctx.config.workerName,
      triggerReason: currentRetryCount > 0 ? "retry" : "initial",
    });
  } catch (e) {
    await releaseExecutionClaimToPending(ctx.supabase, id);
    throw e;
  }

  const aLog = attemptLogFields(attempt);

  await createExecutionEventSafe(ctx.supabase, {
    executionId: id,
    attemptId: attempt.id,
    eventType: "ATTEMPT_STARTED",
    eventStatus: "INFO",
    message: "Execution attempt started",
    metadata: {
      attemptNo: attempt.attempt_no,
      triggerReason: currentRetryCount > 0 ? "retry" : "initial",
      retryCount: currentRetryCount,
    },
  });

  const traceId = ctx.config.traceIdEnabled ? createTraceId(id) : undefined;

  let heartbeatTimer: ReturnType<typeof setInterval> | undefined;
  try {
    await touchExecutionHeartbeat(ctx.supabase, { executionId: id });

    heartbeatTimer = setInterval(() => {
      void (async () => {
        try {
          await touchExecutionHeartbeat(ctx.supabase, { executionId: id });
          logExecution({
            executionId: id,
            ...aLog,
            step: "HEARTBEAT",
          });
        } catch (heartbeatError: unknown) {
          const msg =
            heartbeatError instanceof Error ? heartbeatError.message : String(heartbeatError);
          console.error("[WORKER][HEARTBEAT][ERROR]", { executionId: id, message: msg });
          await createExecutionEventSafe(ctx.supabase, {
            executionId: id,
            attemptId: attempt.id,
            eventType: "HEARTBEAT_ERROR",
            eventStatus: "FAILED",
            message: msg,
          });
        }
      })();
    }, workerConfig.heartbeatIntervalMs);

    await createExecutionEventSafe(ctx.supabase, {
      executionId: id,
      attemptId: attempt.id,
      eventType: "BRIDGE_SELECTED",
      eventStatus: "INFO",
      message: "Bridge selected for execution",
      metadata: {
        bridgeType: execution.bridge_type ?? "MYSHOP",
        bridgeMode: resolveMyshopExecutionMode(execution.payload),
      },
    });

    logExecution({
      executionId: id,
      ...aLog,
      step: "BRIDGE_SELECTED",
      eventType: "BRIDGE_SELECTED",
      data: {
        bridgeType: execution.bridge_type ?? "MYSHOP",
        bridgeMode: resolveMyshopExecutionMode(execution.payload),
      },
    });

    logExecution({
      executionId: id,
      ...aLog,
      step: "START",
      data: { retryCount: currentRetryCount, maxRetryCount: maxRetryCount ?? null },
    });

    const res = await bridge.execute({
      executionId: id,
      attemptId: attempt.id,
      supabase: ctx.supabase,
      payload: toPayloadRecord(execution.payload),
      traceId,
      timeoutMs: ctx.config.bridgeTimeoutMs,
      meta: {
        agentId: ctx.config.agentId,
        requestedAt: new Date().toISOString(),
      },
    });

    if (res.shouldStop) {
      const classified = classifyBridgeFailure({
        error: res.error,
        errorCode: res.errorCode,
        shouldStop: true,
      });
      await createExecutionEventSafe(ctx.supabase, {
        executionId: id,
        attemptId: attempt.id,
        eventType: "EXECUTION_STOPPED",
        eventStatus: "STOPPED",
        message: classified.message,
        errorCode: classified.code,
        metadata: { attemptNo: attempt.attempt_no },
      });
      logExecution({
        executionId: id,
        ...aLog,
        step: "STOPPED",
        message: classified.message,
        errorPolicy: classified.policy,
        errorCode: classified.code,
        data: res.data,
      });
      await completeExecutionAttempt(ctx.supabase, {
        attemptId: attempt.id,
        status: "STOPPED",
        error: classified.message,
        result: res.data,
      });
      await updateExecutionResult(ctx.supabase, {
        executionId: id,
        status: "STOPPED",
        result: res.data,
        error: classified.message,
        clearNextRetryAt: true,
      });
      return;
    }

    if (!res.success) {
      const classified = classifyBridgeFailure({
        error: res.error,
        errorCode: res.errorCode,
        shouldStop: false,
      });

      await completeExecutionAttempt(ctx.supabase, {
        attemptId: attempt.id,
        status: "FAILED",
        error: classified.message,
        result: res.data,
      });

      const countAllowsRetry = shouldRetryExecution({
        retryCount: currentRetryCount,
        maxRetryCount,
      });

      if (classified.retryable && countAllowsRetry) {
        const nextRetryAt = getNextRetryAt({
          retryCount: currentRetryCount,
        });

        await createExecutionEventSafe(ctx.supabase, {
          executionId: id,
          attemptId: attempt.id,
          eventType: "EXECUTION_RETRY_SCHEDULED",
          eventStatus: "RETRY",
          message: classified.message,
          errorCode: classified.code,
          metadata: {
            attemptNo: attempt.attempt_no,
            retryCount: currentRetryCount + 1,
            nextRetryAt,
          },
        });

        logExecution({
          executionId: id,
          ...aLog,
          step: "RETRY_SCHEDULED",
          message: classified.message,
          errorPolicy: classified.policy,
          errorCode: classified.code,
          data: {
            retryCount: currentRetryCount + 1,
            nextRetryAt,
            maxRetryCount: maxRetryCount ?? null,
          },
        });

        await scheduleExecutionRetry(ctx.supabase, {
          executionId: id,
          retryCount: currentRetryCount + 1,
          error: classified.message,
          nextRetryAt,
        });
        return;
      }

      await createExecutionEventSafe(ctx.supabase, {
        executionId: id,
        attemptId: attempt.id,
        eventType: "EXECUTION_FAILED_FINAL",
        eventStatus: "FAILED",
        message: classified.message,
        errorCode: classified.code,
        metadata: {
          attemptNo: attempt.attempt_no,
          retryCount: currentRetryCount,
          maxRetryCount: maxRetryCount ?? null,
        },
      });

      logExecution({
        executionId: id,
        ...aLog,
        step: "FAILED_FINAL",
        message: classified.message,
        errorPolicy: classified.policy,
        errorCode: classified.code,
        data: {
          retryCount: currentRetryCount,
          maxRetryCount: maxRetryCount ?? null,
        },
      });

      await updateExecutionResult(ctx.supabase, {
        executionId: id,
        status: "FAILED",
        error: classified.message,
        clearNextRetryAt: true,
      });
      return;
    }

    await completeExecutionAttempt(ctx.supabase, {
      attemptId: attempt.id,
      status: "SUCCESS",
      result: res.data,
    });

    logExecution({ executionId: id, ...aLog, step: "SUCCESS", data: res.data });

    await createExecutionEventSafe(ctx.supabase, {
      executionId: id,
      attemptId: attempt.id,
      eventType: "EXECUTION_SUCCEEDED",
      eventStatus: "SUCCESS",
      message: "Execution completed successfully",
      metadata: { attemptNo: attempt.attempt_no },
    });

    await updateExecutionResult(ctx.supabase, {
      executionId: id,
      status: "SUCCESS",
      result: res.data,
      clearNextRetryAt: true,
    });
  } catch (e: unknown) {
    const classified = classifyThrownError(e);

    await completeExecutionAttempt(ctx.supabase, {
      attemptId: attempt.id,
      status: "FAILED",
      error: classified.message,
    });

    await createExecutionEventSafe(ctx.supabase, {
      executionId: id,
      attemptId: attempt.id,
      eventType: "EXECUTION_EXCEPTION",
      eventStatus: classified.retryable ? "RETRY" : "FAILED",
      message: classified.message,
      errorCode: classified.code,
      metadata: {
        attemptNo: attempt.attempt_no,
        retryable: classified.retryable,
      },
    });

    const countAllowsRetry = shouldRetryExecution({
      retryCount: currentRetryCount,
      maxRetryCount,
    });

    if (classified.retryable && countAllowsRetry) {
      const nextRetryAt = getNextRetryAt({
        retryCount: currentRetryCount,
      });

      await createExecutionEventSafe(ctx.supabase, {
        executionId: id,
        attemptId: attempt.id,
        eventType: "EXECUTION_RETRY_SCHEDULED",
        eventStatus: "RETRY",
        message: classified.message,
        errorCode: classified.code,
        metadata: {
          attemptNo: attempt.attempt_no,
          retryCount: currentRetryCount + 1,
          nextRetryAt,
        },
      });

      logExecution({
        executionId: id,
        ...aLog,
        step: "RETRY_SCHEDULED_EXCEPTION",
        message: classified.message,
        errorPolicy: classified.policy,
        errorCode: classified.code,
        data: {
          retryCount: currentRetryCount + 1,
          nextRetryAt,
          maxRetryCount: maxRetryCount ?? null,
        },
      });

      await scheduleExecutionRetry(ctx.supabase, {
        executionId: id,
        retryCount: currentRetryCount + 1,
        error: classified.message,
        nextRetryAt,
      });
      return;
    }

    await createExecutionEventSafe(ctx.supabase, {
      executionId: id,
      attemptId: attempt.id,
      eventType: "EXECUTION_FAILED_FINAL",
      eventStatus: "FAILED",
      message: classified.message,
      errorCode: classified.code,
      metadata: {
        attemptNo: attempt.attempt_no,
        retryCount: currentRetryCount,
        maxRetryCount: maxRetryCount ?? null,
      },
    });

    logExecution({
      executionId: id,
      ...aLog,
      step: "FAILED_FINAL_EXCEPTION",
      message: classified.message,
      errorPolicy: classified.policy,
      errorCode: classified.code,
      data: {
        retryCount: currentRetryCount,
        maxRetryCount: maxRetryCount ?? null,
      },
    });

    await updateExecutionResult(ctx.supabase, {
      executionId: id,
      status: "FAILED",
      error: classified.message,
      clearNextRetryAt: true,
    });
  } finally {
    if (heartbeatTimer) {
      clearInterval(heartbeatTimer);
      heartbeatTimer = undefined;
    }
  }
}

/**
 * Supabase `executions` 파이프라인 1틱 — PENDING 조회 → claim → processExecution.
 */
export async function runWorkerOnce(ctx: ExecutionWorkerContext): Promise<void> {
  const recovered = await recoverStaleExecutions(ctx.supabase, {
    staleThresholdMs: workerConfig.staleThresholdMs,
  });
  if (recovered.length > 0) {
    log("WORKER][RECOVERY", "stale RUNNING executions recovered", {
      recoveredCount: recovered.length,
      reason: "stale-heartbeat",
    });
  }

  const execution = await getNextPendingExecution(ctx.supabase);

  if (!execution) {
    log("WORKER][EXEC", "no pending execution");
    return;
  }

  await createExecutionEventSafe(ctx.supabase, {
    executionId: execution.id,
    attemptId: null,
    eventType: "EXECUTION_PICKED",
    eventStatus: "INFO",
    message: "Pending execution selected by worker",
    metadata: {
      status: execution.status,
      bridgeType: execution.bridge_type ?? null,
    },
  });

  const claimed = await claimExecution(ctx.supabase, execution.id);

  if (!claimed) {
    log("WORKER][EXEC", `execution already claimed by another worker id=${execution.id}`);
    return;
  }

  await createExecutionEventSafe(ctx.supabase, {
    executionId: claimed.id,
    attemptId: null,
    eventType: "EXECUTION_CLAIMED",
    eventStatus: "INFO",
    message: "Execution claimed and moved to RUNNING",
    metadata: {
      startedAt: claimed.started_at ?? null,
      heartbeatAt: claimed.heartbeat_at ?? null,
    },
  });

  const bridge = resolveBridge(
    {
      bridgeType: claimed.bridge_type,
      provider: claimed.provider,
      payload: claimed.payload,
    },
    { bridges: ctx.bridges, config: ctx.config }
  );

  await processExecution(ctx, claimed, bridge);
}

/**
 * execution 루프 — 예외는 삼키고 다음 tick 에서 계속.
 */
export function startExecutionWorkerLoop(
  intervalMs: number,
  ctx: ExecutionWorkerContext
): ReturnType<typeof setInterval> {
  return setInterval(() => {
    void (async () => {
      try {
        await runWorkerOnce(ctx);
      } catch (error) {
        console.error("[WORKER][LOOP][ERROR]", error);
      }
    })();
  }, intervalMs);
}

export function createExecutionWorkerContext(
  config: WorkerConfig,
  bridges: WorkerRuntimeBridges
): ExecutionWorkerContext | null {
  if (!config.supabaseUrl || !config.supabaseKey) {
    return null;
  }
  const supabase = createClient(config.supabaseUrl, config.supabaseKey);
  return { config, bridges, supabase };
}
