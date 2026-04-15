import { BridgeConnection } from "./bridgeConnection.js";
import { handleExecuteCommand } from "./handleExecute.js";

const K = {
  wsUrl: "bridgeWsUrl",
  agentId: "agentId",
  token: "bridgeToken",
} as const;

export function startBridgeClient(): void {
  chrome.storage.local.get([K.wsUrl, K.agentId, K.token], async (r) => {
    const wsUrl = (r[K.wsUrl] as string | undefined) || "ws://127.0.0.1:3020/ws";
    const agentId = (r[K.agentId] as string | undefined)?.trim() || "";
    const token = (r[K.token] as string | undefined)?.trim() || undefined;

    if (!agentId) {
      console.error(
        "[extension-bridge] agentId missing — chrome.storage.local.set({ agentId: '<uuid>' })"
      );
      return;
    }

    const conn = new BridgeConnection({
      wsUrl,
      agentId,
      token,
      onExecute: handleExecuteCommand,
    });
    try {
      await conn.connect();
      console.info("[extension-bridge] connected", wsUrl, "agentId=", agentId);
    } catch (e) {
      console.error("[extension-bridge] connect failed", e);
    }
  });
}
