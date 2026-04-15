import { executeFlow } from "../../background/executors/flowExecutor.js";
import type { FlowRunResult } from "../../background/executors/flowExecutor.js";
import { buildConfirmFinalizePaymentFlow } from "../actions/confirmPageFlowBuilder.js";
import { buildRequestSubmitApprovalFlow } from "../actions/requestPageFlowBuilder.js";
import { confirmPageSelectors } from "../actions/confirmPageSelectors.js";
import { waitForTextAny } from "../actions/domActionUtils.js";
import { requestPageSelectors } from "../actions/requestPageSelectors.js";

/**
 * completion / 승인·확정 계열 — `flowExecutor` + flow builder + (선택) 성공 문구 검증.
 */
export type CompletionFlowActionResult =
  | { success: true; message: string; data?: Record<string, unknown> }
  | { success: false; message: string; errorCode: string; data?: Record<string, unknown> };

function mapFlowData(flowResult: FlowRunResult): Record<string, unknown> {
  if (!flowResult.success) {
    if ("aborted" in flowResult && flowResult.aborted) {
      return {
        errorCode: flowResult.errorCode,
        message: flowResult.message,
      };
    }
    return {
      failedStep: flowResult.failedStep,
      executedStepCount: flowResult.executedStepCount,
      matchedSelector: flowResult.matchedSelector,
      matchedText: flowResult.matchedText,
      stepReports: flowResult.stepReports,
    };
  }
  return {
    executedStepCount: flowResult.executedStepCount,
    matchedSelector: flowResult.matchedSelector,
    matchedText: flowResult.matchedText,
    stepReports: flowResult.stepReports,
  };
}

/**
 * 승인: flow builder → 본문 successKeywords 검증(키워드가 있을 때만 엄격 실패).
 */
export async function executeRequestSubmitApprovalFlow(): Promise<CompletionFlowActionResult> {
  const flowResult = await executeFlow(document, buildRequestSubmitApprovalFlow(), {
    defaultWaitMs: 8000,
  });

  if (!flowResult.success) {
    return {
      success: false,
      message: flowResult.message,
      errorCode: flowResult.errorCode ?? "FLOW_EXECUTION_FAILED",
      data: mapFlowData(flowResult),
    };
  }

  const keywords = requestPageSelectors.successKeywords;
  if (keywords.length === 0) {
    return {
      success: true,
      message: "REQUEST_SUBMIT_APPROVAL completed (no success keywords configured)",
      data: {
        ...mapFlowData(flowResult),
        successHintMatched: false,
      },
    };
  }

  const verify = await waitForTextAny(keywords, 6000);
  if (!verify.ok) {
    return {
      success: false,
      message: "Approve flow completed but success hint text was not detected",
      errorCode: "SUCCESS_CONDITION_NOT_MET",
      data: {
        ...mapFlowData(flowResult),
        successHintMatched: false,
        successKeywordsChecked: [...keywords],
      },
    };
  }

  return {
    success: true,
    message: "REQUEST_SUBMIT_APPROVAL completed",
    data: {
      ...mapFlowData(flowResult),
      successHintMatched: true,
      matchedSuccessKeyword: verify.keyword,
    },
  };
}

/**
 * finalize: flow builder → successKeywords 검증.
 */
export async function executeFinalizePaymentFlow(): Promise<CompletionFlowActionResult> {
  const flowResult = await executeFlow(document, buildConfirmFinalizePaymentFlow(), {
    defaultWaitMs: 8000,
  });

  if (!flowResult.success) {
    return {
      success: false,
      message: flowResult.message,
      errorCode: flowResult.errorCode ?? "FLOW_EXECUTION_FAILED",
      data: mapFlowData(flowResult),
    };
  }

  const keywords = confirmPageSelectors.successKeywords;
  if (keywords.length === 0) {
    return {
      success: true,
      message: "CONFIRM_FINALIZE_PAYMENT completed (no success keywords configured)",
      data: {
        ...mapFlowData(flowResult),
        successHintMatched: false,
      },
    };
  }

  const verify = await waitForTextAny(keywords, 6000);
  if (!verify.ok) {
    return {
      success: false,
      message: "Finalize flow completed but success hint text was not detected",
      errorCode: "SUCCESS_CONDITION_NOT_MET",
      data: {
        ...mapFlowData(flowResult),
        successHintMatched: false,
        successKeywordsChecked: [...keywords],
      },
    };
  }

  return {
    success: true,
    message: "CONFIRM_FINALIZE_PAYMENT completed",
    data: {
      ...mapFlowData(flowResult),
      successHintMatched: true,
      matchedSuccessKeyword: verify.keyword,
    },
  };
}

/** finalize 첫 클릭만 `clickAny` flow 로 실행할 때 (디버그·폴백용). */
export async function executeFinalizePaymentClickOnlyFlow(): Promise<CompletionFlowActionResult> {
  const flowResult = await executeFlow(
    document,
    [
      {
        type: "clickAny",
        selectors: [...confirmPageSelectors.finalizeButtonCandidates],
        timeoutMs: 6000,
      },
    ],
    { defaultWaitMs: 8000 }
  );
  if (!flowResult.success) {
    return {
      success: false,
      message: flowResult.message,
      errorCode: flowResult.errorCode ?? "FLOW_EXECUTION_FAILED",
      data: mapFlowData(flowResult),
    };
  }
  return {
    success: true,
    message: "finalize click step completed",
    data: mapFlowData(flowResult),
  };
}
