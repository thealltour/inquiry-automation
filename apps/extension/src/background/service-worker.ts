import { startBridgeClient } from "./bridge/bridgeClient.js";
import { routeProviderCommand } from "./provider/providerCommandRouter.js";
import { ProviderRouterMessageTypes } from "./provider/providerMessageTypes.js";
import type { ProviderExecutionCommand } from "./provider/providerContract.js";
import { invalidateRegisteredTabByTabId } from "./provider/providerTabRegistry.js";

chrome.runtime.onMessage.addListener((message: unknown, _sender, sendResponse) => {
  if (
    message &&
    typeof message === "object" &&
    (message as { type?: string }).type === ProviderRouterMessageTypes.ROUTE_PROVIDER_COMMAND
  ) {
    const cmd = (message as { command?: unknown }).command;
    if (!cmd || typeof cmd !== "object") {
      sendResponse({
        success: false,
        message: "Missing command",
        errorCode: "INVALID_PAYLOAD",
      });
      return true;
    }
    void routeProviderCommand(cmd as ProviderExecutionCommand)
      .then(sendResponse)
      .catch((e: unknown) => {
        sendResponse({
          success: false,
          message: e instanceof Error ? e.message : String(e),
          errorCode: "UNKNOWN_ERROR",
        });
      });
    return true;
  }
  return false;
});

chrome.runtime.onInstalled.addListener(() => {
  chrome.storage.local.get(["bridgeWsUrl"], (r) => {
    if (!r.bridgeWsUrl) {
      chrome.storage.local.set({ bridgeWsUrl: "ws://127.0.0.1:3020/ws" });
    }
  });
});

chrome.tabs.onRemoved.addListener((tabId) => {
  invalidateRegisteredTabByTabId(tabId);
});

chrome.tabs.onUpdated.addListener((tabId, changeInfo) => {
  if (typeof changeInfo.url === "string" && changeInfo.url.length > 0) {
    invalidateRegisteredTabByTabId(tabId);
  }
});

startBridgeClient();
