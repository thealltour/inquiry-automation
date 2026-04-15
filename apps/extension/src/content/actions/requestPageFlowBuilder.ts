import type { FlowStep } from "../../background/executors/flowExecutor.js";
import { requestPageSelectors } from "./requestPageSelectors.js";

/** 승인 클릭 → (모달) 확인 → (선택) 2차 확인. 성공 문구 검증은 executor에서 별도 수행. */
export function buildRequestSubmitApprovalFlow(): FlowStep[] {
  const steps: FlowStep[] = [
    {
      type: "clickAny",
      selectors: [...requestPageSelectors.approveButtonCandidates],
      timeoutMs: 5000,
    },
    {
      type: "optionalWaitForAnySelector",
      selectors: [...requestPageSelectors.confirmModalCandidates],
      timeoutMs: 3000,
    },
    {
      type: "optionalClickAny",
      selectors: [...requestPageSelectors.confirmButtonCandidates],
      timeoutMs: 3000,
    },
  ];

  if (requestPageSelectors.secondConfirmButtonCandidates.length > 0) {
    steps.push({
      type: "optionalClickAny",
      selectors: [...requestPageSelectors.secondConfirmButtonCandidates],
      timeoutMs: 2000,
    });
  }

  steps.push({ type: "complete" });
  return steps;
}
