import { log } from "../../logger";
import type { BridgeExecuteResult } from "../../bridges/baseExecutionBridge";
import type { Job } from "../../types";
import type { JobExecutor, JobExecutorResult } from "../baseExecutor";
import type { ExecutionContext } from "../executionContext";

function optionalMessageFromData(data: unknown): string | undefined {
  if (data && typeof data === "object" && !Array.isArray(data) && "message" in data) {
    const m = (data as Record<string, unknown>).message;
    if (typeof m === "string") return m;
  }
  return undefined;
}

function mapBridgeToJobResult(br: BridgeExecuteResult): JobExecutorResult {
  if (br.shouldStop) {
    return {
      success: false,
      aborted: true,
      message: br.error,
    };
  }
  if (!br.success) {
    return {
      success: false,
      message: br.error ?? "Bridge request failed",
    };
  }
  return {
    success: true,
    message: optionalMessageFromData(br.data),
  };
}

/**
 * myshop 잡을 외부 실행 채널(`ExecutionBridge`)에 위임하고 결과를 `JobExecutorResult` 로 환원합니다.
 */
export class MyshopExecutor implements JobExecutor {
  async execute(job: Job, context: ExecutionContext): Promise<JobExecutorResult> {
    const trace = context.traceId ?? "(none)";
    const siteLabel = context.resolvedSiteType ?? job.siteType ?? "(unknown)";
    const executorName = this.constructor.name;

    if (context.shouldStop()) {
      return { success: false, aborted: true };
    }

    const bridge = context.bridges?.myshop;
    if (!bridge) {
      context.logger.info(
        `jobId=${job.id} siteType=${siteLabel} executor=${executorName} bridge missing traceId=${trace}`
      );
      return { success: false, message: "Myshop bridge is not configured" };
    }

    context.logger.info(
      `jobId=${job.id} siteType=${siteLabel} executor=${executorName} bridge request start traceId=${trace}`
    );

    let br: BridgeExecuteResult;
    try {
      br = await bridge.execute({
        job,
        traceId: context.traceId,
        timeoutMs: context.config.bridgeTimeoutMs,
        shouldStop: context.shouldStop,
        payload: {
          jobKind: "reply_job",
          inquiryId: job.inquiryId,
          replyText: job.replyText,
          targetAgentId: job.targetAgentId,
          jobStatus: job.status,
        },
        meta: {
          ...context.meta,
          requestedAt: context.now().toISOString(),
        },
      });
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      log(
        "WORKER][FAIL",
        `jobId=${job.id} siteType=${siteLabel} executor=${executorName} bridge error message=${msg}`
      );
      return { success: false, message: msg };
    }

    if (!br.success && !br.shouldStop) {
      const msg = br.error ?? "Bridge request failed";
      if (msg.toLowerCase().includes("timed out")) {
        context.logger.info(
          `jobId=${job.id} siteType=${siteLabel} executor=${executorName} bridge timeout traceId=${trace}`
        );
      }
      log(
        "WORKER][FAIL",
        `jobId=${job.id} siteType=${siteLabel} executor=${executorName} bridge error message=${msg}`
      );
      return mapBridgeToJobResult(br);
    }

    if (br.shouldStop) {
      context.logger.info(
        `jobId=${job.id} siteType=${siteLabel} executor=${executorName} bridge response stopped/aborted traceId=${trace}`
      );
      return mapBridgeToJobResult(br);
    }

    context.logger.info(
      `jobId=${job.id} siteType=${siteLabel} executor=${executorName} bridge response success traceId=${trace}`
    );
    return mapBridgeToJobResult(br);
  }
}
