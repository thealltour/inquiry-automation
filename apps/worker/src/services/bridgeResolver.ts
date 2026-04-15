import type { WorkerConfig } from "../types";
import type { ExecutionBridge } from "../bridges/baseExecutionBridge";
import { MockMyshopBridge } from "../bridges/mockMyshopBridge";
import { MyshopExecutionBridge } from "../bridges/myshopExecutionBridge";
import type { WorkerRuntimeBridges } from "../bridges/createBridges";
import { workerConfig } from "../config/workerConfig";

function payloadRecord(payload: unknown): Record<string, unknown> {
  if (payload && typeof payload === "object" && !Array.isArray(payload)) {
    return payload as Record<string, unknown>;
  }
  return {};
}

/**
 * execution 용 myshop bridge 모드 — payload.bridgeMode 가 있으면 우선( mock | real 만 허용 ).
 */
export function resolveMyshopExecutionMode(payload: unknown): "mock" | "real" {
  const raw = payloadRecord(payload).bridgeMode;
  if (raw === "real" || raw === "mock") return raw;

  const fromEnv = String(workerConfig.myshopBridgeMode || "mock").toLowerCase().trim();
  if (fromEnv === "real") return "real";
  return "mock";
}

export function resolveBridge(
  params: { bridgeType?: string | null; provider?: string | null; payload?: unknown },
  deps: { bridges: WorkerRuntimeBridges; config: WorkerConfig }
): ExecutionBridge {
  const raw = params.bridgeType ?? params.provider ?? "MYSHOP";
  const bridgeType = String(raw).trim().toUpperCase() || "MYSHOP";

  switch (bridgeType) {
    case "MYSHOP":
    default: {
      if (resolveMyshopExecutionMode(params.payload) === "real") {
        return new MyshopExecutionBridge();
      }
      return deps.bridges.myshop ?? new MockMyshopBridge(deps.config);
    }
  }
}
