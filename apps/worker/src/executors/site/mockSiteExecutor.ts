import { interruptibleSleep } from "../../sleep";
import type { Job, WorkerConfig } from "../../types";
import { decideJobResult } from "../../worker/decideJobResult";
import type { JobExecutor, JobExecutorResult } from "../baseExecutor";
import type { ExecutionContext } from "../executionContext";

function pickProcessingDelayMs(config: WorkerConfig): number {
  const { delayMinMs, delayMaxMs, processingDelayMs } = config;
  if (
    delayMinMs !== undefined &&
    delayMaxMs !== undefined &&
    delayMaxMs >= delayMinMs
  ) {
    return Math.floor(delayMinMs + Math.random() * (delayMaxMs - delayMinMs + 1));
  }
  return processingDelayMs;
}

/**
 * 지연 + 성공/실패 결정만 수행하는 시뮬레이터용 site executor.
 * 실제 사이트 자동화는 동일 디렉터리의 전용 클래스로 교체합니다.
 */
export class MockSiteExecutor implements JobExecutor {
  constructor(private readonly config: WorkerConfig) {}

  async execute(job: Job, context: ExecutionContext): Promise<JobExecutorResult> {
    const executorName = this.constructor.name;
    const siteLabel = context.resolvedSiteType ?? job.siteType ?? "(unknown)";

    if (context.shouldStop()) {
      return { success: false, aborted: true };
    }

    const delayMs = pickProcessingDelayMs(this.config);
    context.logger.info(
      `jobId=${job.id} siteType=${siteLabel} executor=${executorName} delay ${delayMs}ms`
    );

    await interruptibleSleep(delayMs, context.shouldStop);
    if (context.shouldStop()) {
      return { success: false, aborted: true };
    }

    const outcome = decideJobResult(this.config);
    if (outcome === "success") {
      return { success: true };
    }

    const message =
      Math.random() < 0.5 ? "Simulated worker failure" : "Randomized test failure";
    return { success: false, message };
  }
}
