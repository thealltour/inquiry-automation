import type { JobsApi } from "../api/jobsApi";
import { ApiHttpError } from "../api/httpClient";
import type { WorkerRuntimeBridges } from "../bridges/createBridges";
import { createExecutionContext } from "../executors/executionContext";
import {
  createExecutor,
  resolveSiteTypeForExecutor,
} from "../executors/executorFactory";
import { log } from "../logger";
import type { Job, WorkerConfig } from "../types";
import { createTraceId } from "../utils/createTraceId";

/** `success: false` 이고 `message` 없을 때 `jobs/fail` 에만 사용 (고정 문구) */
export const EXECUTOR_FAILURE_MESSAGE_FALLBACK = "Worker execution failed without message";

export async function processJob(
  api: JobsApi,
  job: Job,
  config: WorkerConfig,
  shouldStop: () => boolean,
  bridges: WorkerRuntimeBridges
): Promise<void> {
  const { id: jobId, inquiryId, siteType } = job;
  log("WORKER", `job received id=${jobId} inquiryId=${inquiryId} siteType=${siteType} status=${job.status}`);

  try {
    log("WORKER][START", `POST /jobs/${jobId}/start`);
    await api.startJob(jobId, { agentId: config.agentId });
    log("WORKER][START", `start ok jobId=${jobId}`);
  } catch (e) {
    if (e instanceof ApiHttpError) {
      log("WORKER][FAIL", `start failed jobId=${jobId} status=${e.status} code=${e.apiCode ?? "?"}`, e.message);
    } else {
      log("WORKER][FAIL", `start failed jobId=${jobId}`, e);
    }
    throw e;
  }

  const resolvedSiteType = resolveSiteTypeForExecutor(job, config);
  const resolvedLabel = resolvedSiteType ?? "(none)";
  const traceId = config.traceIdEnabled ? createTraceId(jobId) : undefined;
  const traceLabel = traceId ?? "(disabled)";

  const context = createExecutionContext(shouldStop, resolvedSiteType, {
    config,
    traceId,
    bridges,
    meta: {
      agentId: config.agentId,
      attempt: 1,
    },
  });
  const executor = createExecutor({ config, job, context });
  const executorName = executor.constructor.name;

  log(
    "WORKER][EXEC",
    `jobId=${jobId} siteType=${resolvedLabel} executor=${executorName} traceId=${traceLabel} start`
  );

  let execResult;
  try {
    execResult = await executor.execute(job, context);
  } catch (e) {
    log(
      "WORKER][EXEC",
      `jobId=${jobId} siteType=${resolvedLabel} executor=${executorName} traceId=${traceLabel} threw`,
      e
    );
    throw e;
  }

  /**
   * aborted === true → jobs/success·jobs/fail 호출 금지.
   * (start 는 이미 호출됨 — 잡은 완료 처리하지 않음)
   */
  if (execResult.aborted) {
    log(
      "WORKER][EXEC][ABORT",
      `jobId=${jobId} siteType=${resolvedLabel} executor=${executorName} traceId=${traceLabel} aborted`
    );
    log(
      "WORKER",
      `job ${jobId} not completed via API (aborted) — success/fail not sent; may remain executing`
    );
    return;
  }

  if (execResult.success) {
    log(
      "WORKER][EXEC",
      `jobId=${jobId} siteType=${resolvedLabel} executor=${executorName} traceId=${traceLabel} result success`
    );
  } else {
    const msgForLog = execResult.message ?? "";
    log(
      "WORKER][EXEC",
      `jobId=${jobId} siteType=${resolvedLabel} executor=${executorName} traceId=${traceLabel} result fail${msgForLog ? ` message=${msgForLog}` : ""}`
    );
  }

  const failureMessage = execResult.message ?? EXECUTOR_FAILURE_MESSAGE_FALLBACK;

  try {
    if (execResult.success) {
      log("WORKER][DONE", `POST /jobs/${jobId}/success`);
      await api.markJobSuccess(jobId, { agentId: config.agentId });
      log("WORKER][DONE", `success ok jobId=${jobId}`);
    } else {
      log("WORKER][FAIL", `POST /jobs/${jobId}/fail message="${failureMessage}"`);
      await api.markJobFail(jobId, {
        agentId: config.agentId,
        errorMessage: failureMessage,
      });
      log("WORKER][FAIL", `fail reported ok jobId=${jobId}`);
    }
  } catch (e) {
    if (e instanceof ApiHttpError) {
      log(
        "WORKER][FAIL",
        `completion API error jobId=${jobId} success=${execResult.success} status=${e.status} code=${e.apiCode ?? "?"}`,
        e.message
      );
    } else {
      log("WORKER][FAIL", `completion failed jobId=${jobId}`, e);
    }
    throw e;
  }
}
