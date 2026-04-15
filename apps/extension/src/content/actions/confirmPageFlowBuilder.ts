import type { FlowStep } from "../../background/executors/flowExecutor.js";
import { confirmPageSelectors } from "./confirmPageSelectors.js";

/** finalize → 모달 확인 → (선택) 2차 확인. 성공 문구 검증은 executor에서 별도 수행. */
export function buildConfirmFinalizePaymentFlow(): FlowStep[] {
  const steps: FlowStep[] = [
    {
      type: "clickAny",
      selectors: [...confirmPageSelectors.finalizeButtonCandidates],
      timeoutMs: 5000,
    },
    {
      type: "optionalWaitForAnySelector",
      selectors: [...confirmPageSelectors.confirmModalCandidates],
      timeoutMs: 3000,
    },
    {
      type: "optionalClickAny",
      selectors: [...confirmPageSelectors.confirmButtonCandidates],
      timeoutMs: 3000,
    },
  ];

  if (confirmPageSelectors.secondConfirmButtonCandidates.length > 0) {
    steps.push({
      type: "optionalClickAny",
      selectors: [...confirmPageSelectors.secondConfirmButtonCandidates],
      timeoutMs: 2000,
    });
  }

  steps.push({ type: "complete" });
  return steps;
}
