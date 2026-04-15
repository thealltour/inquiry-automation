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
