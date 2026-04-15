import type { ProviderExecutionCommand, ProviderExecutionResult } from "../provider/providerContract.js";
import { ProviderPageRoles } from "../provider/providerContract.js";

export type RunMode = "RUNNING" | "STOPPED";

export type RuntimeState = {
  runMode: RunMode;
  requestEnabled: boolean;
  confirmEnabled: boolean;
};

/**
 * chrome.storage.local 키:
 * - `providerRunMode`: `"STOPPED"` 이면 전체 중단
 * - `requestEnabled` / `confirmEnabled`: false 이면 해당 pageRole 라우팅 거부
 */
export async function getRuntimeState(): Promise<RuntimeState> {
  const r = await chrome.storage.local.get(["providerRunMode", "requestEnabled", "confirmEnabled"]);
  return {
    runMode: r.providerRunMode === "STOPPED" ? "STOPPED" : "RUNNING",
    requestEnabled: r.requestEnabled !== false,
    confirmEnabled: r.confirmEnabled !== false,
  };
}

export function assertRoutingAllowed(
  state: RuntimeState,
  command: ProviderExecutionCommand
): ProviderExecutionResult | null {
  if (state.runMode === "STOPPED") {
    return {
      success: false,
      shouldStop: true,
      message: "Runtime is stopped",
      errorCode: "RUNTIME_STOPPED",
    };
  }
  if (command.pageRole === ProviderPageRoles.REQUEST_PAGE && !state.requestEnabled) {
    return {
      success: false,
      shouldStop: true,
      message: "Request automation disabled",
      errorCode: "RUNTIME_STOPPED",
    };
  }
  if (command.pageRole === ProviderPageRoles.CONFIRM_PAGE && !state.confirmEnabled) {
    return {
      success: false,
      shouldStop: true,
      message: "Confirm automation disabled",
      errorCode: "RUNTIME_STOPPED",
    };
  }
  return null;
}
