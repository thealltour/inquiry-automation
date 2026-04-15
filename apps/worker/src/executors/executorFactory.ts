import type { Job, ResolvedSiteType, WorkerConfig } from "../types";
import type { JobExecutor } from "./baseExecutor";
import type { ExecutionContext } from "./executionContext";
import { MockSiteExecutor } from "./site/mockSiteExecutor";
import { MyshopExecutor } from "./site/myshopExecutor";

export interface CreateExecutorParams {
  config: WorkerConfig;
  job: Job;
  context: ExecutionContext;
}

/**
 * executor 선택에 쓰는 site 키.
 * `job.siteType` 우선, 없거나 공백이면 `config.siteType` (pull 필터와 동일 필드).
 */
export function resolveSiteTypeForExecutor(
  job: Job,
  config: WorkerConfig
): ResolvedSiteType | undefined {
  const fromJob = job.siteType?.trim();
  if (fromJob) return fromJob;
  const fromConfig = config.siteType?.trim();
  if (fromConfig) return fromConfig;
  return undefined;
}

/**
 * `resolvedSiteType` 기준으로 site executor 선택.
 * - `myshop`: 플레이스홀더 `MyshopExecutor` (아직 throw)
 * - 그 외: `MockSiteExecutor` (시뮬레이션)
 */
export function createExecutor(params: CreateExecutorParams): JobExecutor {
  const resolved = resolveSiteTypeForExecutor(params.job, params.config);
  switch (resolved) {
    case "myshop":
      return new MyshopExecutor();
    default:
      return new MockSiteExecutor(params.config);
  }
}
