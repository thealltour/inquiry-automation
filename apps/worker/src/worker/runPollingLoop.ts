import type { JobsApi } from "../api/jobsApi";
import { ApiHttpError } from "../api/httpClient";
import type { WorkerRuntimeBridges } from "../bridges/createBridges";
import { log } from "../logger";
import { interruptibleSleep } from "../sleep";
import type { WorkerConfig } from "../types";
import { processJob } from "./processJob";

export async function runPollingLoop(
  api: JobsApi,
  config: WorkerConfig,
  shouldStop: () => boolean,
  bridges: WorkerRuntimeBridges
): Promise<void> {
  log("WORKER", "polling loop started");

  while (!shouldStop()) {
    try {
      log("WORKER][PULL", `GET /jobs/pull agentId=${config.agentId} limit=${config.pullLimit}`);
      const items = await api.pullJobs({
        agentId: config.agentId,
        siteType: config.siteType,
        limit: config.pullLimit,
      });

      if (items.length === 0) {
        log("WORKER][PULL", "no jobs");
      } else {
        log("WORKER][PULL", `received ${items.length} job(s)`);
        for (const job of items) {
          if (shouldStop()) break;
          try {
            await processJob(api, job, config, shouldStop, bridges);
          } catch {
            /* 로그는 processJob / pull 에서 처리; 루프는 계속 */
          }
        }
      }
    } catch (e) {
      if (e instanceof ApiHttpError) {
        log(
          "WORKER][PULL",
          `pull failed status=${e.status} code=${e.apiCode ?? "?"}`,
          e.message
        );
      } else {
        log("WORKER][PULL", "pull or loop error", e);
      }
    }

    if (shouldStop()) break;

    log("WORKER", `next poll in ${config.pollIntervalMs}ms`);
    await interruptibleSleep(config.pollIntervalMs, shouldStop);
  }

  log("WORKER", "polling loop stopped");
}
