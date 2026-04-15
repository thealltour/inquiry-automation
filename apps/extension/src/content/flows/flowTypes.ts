/**
 * content 측에서 flow 실행 결과를 참조할 때 사용.
 * 실제 정의는 `background/executors/flowExecutor.ts`.
 *
 * 성공 시: `executedStepCount`, `matchedSelector`(마지막 매칭) 참고.
 * 실패 시: `failedStep`, `errorCode`, 동일 메타가 포함될 수 있음.
 */
export type {
  ExecuteFlowOptions,
  FlowRunResult,
  FlowStep,
  FlowStepReport,
} from "../../background/executors/flowExecutor.js";

export type FlowExecutionResult = import("../../background/executors/flowExecutor.js").FlowRunResult;
