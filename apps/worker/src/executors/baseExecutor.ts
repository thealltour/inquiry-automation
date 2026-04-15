import type { Job } from "../types";
import type { ExecutionContext } from "./executionContext";

/** executor 가 반환하는 실행 결과(API success/fail 와 매핑) */
export interface JobExecutorResult {
  success: boolean;
  message?: string;
  /**
   * true이면 `jobs/success` / `jobs/fail` 호출 금지.
   * (SIGINT 등으로 중단된 경우 — 잡은 완료 처리하지 않음)
   */
  aborted?: boolean;
}

export interface JobExecutor {
  /** 시뮬레이션·자동화 실행 — API `start` 이후 호출 */
  execute(job: Job, context: ExecutionContext): Promise<JobExecutorResult>;
}
