import { workerConfig } from "../config/workerConfig";
import { buildProviderExecutionCommand } from "../services/providerPayloadBuilder";
import { sendProviderRequest } from "../services/providerRequestService";
import { normalizeProviderResponse } from "../services/providerResponseNormalizer";
import { ExecutionBridge, type BridgeExecuteResult } from "./baseExecutionBridge";
import type { BridgeExecuteParams } from "./bridgeTypes";
import { ProviderErrorCodes } from "./providerErrorCodes";
import { ProviderActionTypes } from "../types/providerActionTypes";

/**
 * `WORKER_MYSHOP_*` provider 로 표준 `ProviderExecutionCommand` 를 dispatch.
 * provider 본문은 `normalizeProviderResponse` 로 계약 해석 후 `BridgeExecuteResult` 로만 노출.
 */
export class MyshopExecutionBridge extends ExecutionBridge {
  override async execute(params: BridgeExecuteParams): Promise<BridgeExecuteResult> {
    const executionId = params.executionId ?? params.job?.id;
    if (!executionId) {
      return {
        success: false,
        error: "executionId (or job.id) is required",
        errorCode: ProviderErrorCodes.INVALID_PAYLOAD,
      };
    }

    const built = buildProviderExecutionCommand(params.payload);
    if (!built.ok) {
      return {
        success: false,
        error: built.error,
        errorCode: built.errorCode,
        data: built.field ? { invalidField: built.field } : undefined,
      };
    }

    const command = built.command;
    const isHealthcheck = command.action === ProviderActionTypes.HEALTHCHECK;
    const path = isHealthcheck ? workerConfig.myshopHealthcheckPath : workerConfig.myshopExecutePath;

    const response = await sendProviderRequest({
      supabase: params.supabase,
      executionId,
      attemptId: params.attemptId ?? null,
      path,
      method: "POST",
      body: {
        executionId,
        attemptId: params.attemptId ?? null,
        workerName: workerConfig.workerName,
        command,
      },
      providerEventContext: {
        action: command.action,
        pageRole: command.pageRole,
      },
    });

    if (!response.ok) {
      return {
        success: false,
        error: response.error,
        errorCode: response.errorCode,
        data: response.body,
      };
    }

    const normalized = normalizeProviderResponse(response.body);

    if (!normalized.ok) {
      return {
        success: false,
        error: normalized.message,
        errorCode: normalized.errorCode,
        data: normalized.raw,
      };
    }

    if (normalized.success === true) {
      return {
        success: true,
        data: normalized.data,
      };
    }

    if (normalized.shouldStop) {
      return {
        success: false,
        shouldStop: true,
        error: normalized.message,
        errorCode: normalized.errorCode,
        data: normalized.data,
      };
    }

    return {
      success: false,
      error: normalized.message,
      errorCode: normalized.errorCode,
      data: normalized.data,
    };
  }
}
