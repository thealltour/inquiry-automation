import type { WorkerRuntimeBridges } from "../bridges/createBridges";
import { log } from "../logger";
import type { LogTag } from "../logger";
import type { ResolvedSiteType, WorkerConfig } from "../types";

/** bridge `POST /execute` 의 `meta` 에 실리는 worker 측 정보 */
export interface ExecutionContextMeta {
  agentId?: string;
  attempt?: number;
}

/**
 * executor 가 전역에 의존하지 않고 받는 실행 환경.
 * bridge / trace / config 는 주입되며, executor 가 직접 싱글톤에 붙지 않게 합니다.
 */
export interface ExecutionContext {
  shouldStop: () => boolean;
  now: () => Date;
  /** `job.siteType ?? config.siteType` — executor 분기·로그용 */
  resolvedSiteType: ResolvedSiteType | undefined;
  config: WorkerConfig;
  traceId?: string;
  bridges?: WorkerRuntimeBridges;
  /** bridge 요청 `meta` 로 전달 */
  meta: ExecutionContextMeta;
  logger: {
    info: (message: string, extra?: unknown) => void;
    warn: (message: string, extra?: unknown) => void;
    error: (message: string, extra?: unknown) => void;
  };
}

const EXEC_TAG: LogTag = "WORKER][EXEC";

export interface CreateExecutionContextInput {
  config: WorkerConfig;
  traceId?: string;
  bridges?: WorkerRuntimeBridges;
  meta: ExecutionContextMeta;
}

export function createExecutionContext(
  shouldStop: () => boolean,
  resolvedSiteType: ResolvedSiteType | undefined,
  parts: CreateExecutionContextInput
): ExecutionContext {
  return {
    shouldStop,
    now: () => new Date(),
    resolvedSiteType,
    config: parts.config,
    traceId: parts.traceId,
    bridges: parts.bridges,
    meta: parts.meta,
    logger: {
      info: (message, extra) => log(EXEC_TAG, message, extra),
      warn: (message, extra) => log(EXEC_TAG, message, extra),
      error: (message, extra) => log(EXEC_TAG, message, extra),
    },
  };
}
