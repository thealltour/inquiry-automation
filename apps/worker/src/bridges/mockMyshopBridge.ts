import { interruptibleSleep } from "../sleep";
import type { WorkerConfig } from "../types";
import { ExecutionBridge, type BridgeExecuteResult } from "./baseExecutionBridge";
import type { BridgeExecuteParams } from "./bridgeTypes";
import { ProviderErrorCodes } from "./providerErrorCodes";

function metaPayload(params: BridgeExecuteParams): Record<string, unknown> {
  return {
    traceId: params.traceId,
    executionId: params.executionId,
    jobId: params.job?.id,
  };
}

/**
 * 외부 서버 없이 myshop executor 경로를 검증하기 위한 mock bridge.
 */
export class MockMyshopBridge extends ExecutionBridge {
  constructor(private readonly config: WorkerConfig) {
    super();
  }

  override async execute(params: BridgeExecuteParams): Promise<BridgeExecuteResult> {
    const payload = (params.payload ?? {}) as Record<string, unknown>;

    if (payload.shouldStop === true) {
      return {
        success: false,
        shouldStop: true,
        error: "Mock requested stop",
        errorCode: "RUNTIME_STOPPED",
        data: { reason: "mock-stop" },
      };
    }

    if (payload.forceTimeout === true) {
      return {
        success: false,
        error: "Mock timeout",
        errorCode: ProviderErrorCodes.TIMEOUT,
      };
    }

    if (payload.forceInvalidPayload === true) {
      return {
        success: false,
        error: "Mock invalid payload",
        errorCode: ProviderErrorCodes.INVALID_PAYLOAD,
      };
    }

    if (payload.forceInvalidProviderResponse === true) {
      return {
        success: false,
        error: "Mock invalid provider response",
        errorCode: ProviderErrorCodes.INVALID_PROVIDER_RESPONSE,
      };
    }

    if (params.shouldStop?.()) {
      return {
        success: false,
        shouldStop: true,
        error: "Mock bridge aborted before run",
        errorCode: "STOPPED",
      };
    }

    await interruptibleSleep(50, () => params.shouldStop?.() ?? false);
    if (params.shouldStop?.()) {
      return {
        success: false,
        shouldStop: true,
        error: "Mock bridge aborted during run",
        errorCode: "STOPPED",
      };
    }

    const mode = this.config.myshopMockResult;
    if (mode === "aborted") {
      return {
        success: false,
        shouldStop: true,
        error: "Mock bridge simulated abort",
        errorCode: "STOPPED",
      };
    }
    if (mode === "fail") {
      return {
        success: false,
        error: "Mock bridge simulated failure",
        errorCode: ProviderErrorCodes.UNKNOWN_ERROR,
        data: { ...metaPayload(params), mock: true, payload },
      };
    }
    return {
      success: true,
      data: {
        ...metaPayload(params),
        mock: true,
        payload,
        message: "Mock bridge simulated success",
      },
    };
  }
}
