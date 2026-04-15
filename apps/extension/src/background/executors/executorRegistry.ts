import type { BridgeStatus } from "../ws/messageTypes.js";
import type { ProviderExecutionCommand, ProviderExecutionResult } from "../provider/providerContract.js";
import { routeProviderCommand } from "../provider/providerCommandRouter.js";
import { runMyshopExecuteTask } from "./myshopExecuteTask.js";

export type SiteExecuteResult = {
  status: BridgeStatus;
  message?: string;
  metadata?: Record<string, unknown>;
};

function parseProviderCommand(
  payload: Record<string, unknown> | undefined
): ProviderExecutionCommand | null {
  const raw = payload?.providerCommand;
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const c = raw as Record<string, unknown>;
  if (typeof c.action !== "string" || typeof c.pageRole !== "string") return null;
  return raw as ProviderExecutionCommand;
}

function mapProviderExecutionToBridge(r: ProviderExecutionResult): SiteExecuteResult {
  if (r.success) {
    return {
      status: "success",
      message: r.message ?? "provider command ok",
      metadata: { providerExecution: r },
    };
  }
  if (r.shouldStop) {
    return {
      status: "aborted",
      message: r.message ?? r.errorCode ?? "stopped",
      metadata: { providerExecution: r },
    };
  }
  return {
    status: "fail",
    message: r.message ?? r.errorCode ?? "provider command failed",
    metadata: { providerExecution: r },
  };
}

export async function runSiteExecute(
  siteType: string | undefined,
  payload?: Record<string, unknown>
): Promise<SiteExecuteResult> {
  if (siteType === "myshop") {
    if (payload && Object.prototype.hasOwnProperty.call(payload, "providerCommand")) {
      const cmd = parseProviderCommand(payload);
      if (!cmd) {
        return {
          status: "fail",
          message: "Invalid providerCommand: expected object with string action and pageRole",
          metadata: { errorCode: "INVALID_PAYLOAD" },
        };
      }
      const result = await routeProviderCommand(cmd);
      return mapProviderExecutionToBridge(result);
    }
    return runMyshopExecuteTask(payload);
  }
  return { status: "fail", message: `Unknown siteType: ${siteType ?? "(none)"}` };
}
