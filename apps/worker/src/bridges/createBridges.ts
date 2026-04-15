import type { WorkerConfig } from "../types";
import type { ExecutionBridge } from "./baseExecutionBridge";
import { MockMyshopBridge } from "./mockMyshopBridge";
import { MyshopHttpBridgeClient } from "./myshopBridgeClient";

export interface WorkerRuntimeBridges {
  myshop?: ExecutionBridge;
}

/**
 * 앱 시작 시 한 번 생성해 poll 루프에서 재사용합니다.
 */
export function createBridgesFromConfig(config: WorkerConfig): WorkerRuntimeBridges {
  const myshop: ExecutionBridge =
    config.myshopBridgeMode === "http"
      ? new MyshopHttpBridgeClient({
          baseUrl: config.bridgeBaseUrl ?? "",
          defaultTimeoutMs: config.bridgeTimeoutMs,
          apiKey: config.bridgeApiKey,
        })
      : new MockMyshopBridge(config);

  return { myshop };
}
