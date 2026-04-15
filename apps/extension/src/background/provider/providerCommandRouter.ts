import type { ProviderExecutionCommand, ProviderExecutionResult } from "./providerContract.js";
import { ProviderMessageTypes } from "./providerMessageTypes.js";
import { logProviderCommand } from "./providerCommandLogger.js";
import { resolveTabForPageRole } from "./providerTabResolver.js";
import { invalidateRegisteredTab, setRegisteredTab } from "./providerTabRegistry.js";
import { assertRoutingAllowed, getRuntimeState } from "../orchestrator/runtimeState.js";

const DEFAULT_CONTENT_RESPONSE_TIMEOUT_MS = 10_000;

function shouldInvalidateRegistryOnResult(result: ProviderExecutionResult): boolean {
  const code = result.errorCode;
  if (!code) return false;
  return (
    code === "PAGE_CONTEXT_MISMATCH" ||
    code === "TAB_NOT_READY" ||
    code === "EXTENSION_UNAVAILABLE" ||
    code === "TAB_STALE" ||
    code === "TAB_URL_CHANGED"
  );
}

async function ensureContentScript(tabId: number): Promise<void> {
  await chrome.scripting.executeScript({
    target: { tabId },
    files: ["dist/content/myshopContent.js"],
  });
}

function sendMessageToTab(
  tabId: number,
  message: unknown,
  timeoutMs: number
): Promise<ProviderExecutionResult> {
  return new Promise((resolve) => {
    let finished = false;

    const timer = setTimeout(() => {
      if (finished) return;
      finished = true;
      resolve({
        success: false,
        message: `Content response timeout after ${timeoutMs}ms`,
        errorCode: "CONTENT_RESPONSE_TIMEOUT",
      });
    }, timeoutMs);

    try {
      chrome.tabs.sendMessage(tabId, message, (response) => {
        if (finished) return;
        finished = true;
        clearTimeout(timer);

        const lastError = chrome.runtime.lastError;
        if (lastError?.message) {
          const msg = lastError.message;
          const isNoReceiver =
            msg.includes("Receiving end does not exist") ||
            msg.includes("Could not establish connection");
          resolve({
            success: false,
            message: msg,
            errorCode: isNoReceiver ? "TAB_NOT_READY" : "EXTENSION_UNAVAILABLE",
          });
          return;
        }

        if (response == null) {
          resolve({
            success: false,
            message: "No response from content script",
            errorCode: "EXTENSION_UNAVAILABLE",
          });
          return;
        }

        if (typeof response !== "object" || !("success" in response)) {
          resolve({
            success: false,
            message: "Malformed content script response",
            errorCode: "EXTENSION_UNAVAILABLE",
          });
          return;
        }

        resolve(response as ProviderExecutionResult);
      });
    } catch (e) {
      if (finished) return;
      finished = true;
      clearTimeout(timer);
      resolve({
        success: false,
        message: e instanceof Error ? e.message : String(e),
        errorCode: "UNKNOWN_ERROR",
      });
    }
  });
}

export async function routeProviderCommand(
  command: ProviderExecutionCommand
): Promise<ProviderExecutionResult> {
  const startedAt = Date.now();

  const gate = assertRoutingAllowed(await getRuntimeState(), command);
  if (gate) {
    logProviderCommand({
      step: "RUNTIME_GATE",
      action: command.action,
      pageRole: command.pageRole,
      message: gate.message,
    });
    return gate;
  }

  logProviderCommand({
    step: "ROUTER_START",
    action: command.action,
    pageRole: command.pageRole,
  });

  const resolved = await resolveTabForPageRole(command.pageRole);
  if (!resolved.ok) {
    logProviderCommand({
      step: "TAB_RESOLVE_FAILED",
      action: command.action,
      pageRole: command.pageRole,
      message: resolved.message,
    });
    return {
      success: false,
      message: resolved.message,
      errorCode: resolved.errorCode,
      data: {
        pageRole: command.pageRole,
        routingSource: "none" as const,
        registryUpdated: false,
        registryInvalidated: false,
        tabCacheUpdated: false,
        registryUsed: false,
      },
    };
  }

  const tabId = resolved.tab.id!;
  const candidateCount = resolved.candidates.length;

  logProviderCommand({
    step: resolved.source === "registry" ? "TAB_SELECTED_FROM_REGISTRY" : "TAB_SELECTED_FROM_SCAN",
    action: command.action,
    pageRole: command.pageRole,
    data: {
      tabId,
      candidateCount,
      routingSource: resolved.source,
      url: resolved.tab.url ? String(resolved.tab.url).slice(0, 200) : undefined,
    },
  });

  try {
    await ensureContentScript(tabId);
  } catch (e) {
    const message = e instanceof Error ? e.message : String(e);
    invalidateRegisteredTab({ pageRole: command.pageRole });
    logProviderCommand({
      step: "SCRIPT_INJECT_FAILED",
      pageRole: command.pageRole,
      action: command.action,
      message,
      data: { tabId, registryInvalidated: true },
    });
    return {
      success: false,
      message: `Content script injection failed: ${message}`,
      errorCode: "TAB_NOT_READY",
      data: {
        tabId,
        candidateCount,
        pageRole: command.pageRole,
        routingSource: resolved.source,
        registryUpdated: false,
        registryInvalidated: true,
        tabCacheUpdated: false,
        registryUsed: resolved.source === "registry",
      },
    };
  }

  const rawTimeout = command.metadata?.contentResponseTimeoutMs;
  const timeoutMs =
    typeof rawTimeout === "number" && rawTimeout > 0
      ? Math.min(rawTimeout, 120_000)
      : DEFAULT_CONTENT_RESPONSE_TIMEOUT_MS;

  const result = await sendMessageToTab(
    tabId,
    { type: ProviderMessageTypes.EXECUTE_PROVIDER_COMMAND, command },
    timeoutMs
  );

  const elapsedMs = Date.now() - startedAt;

  let registryUpdated = false;
  let registryInvalidated = false;

  if (result.success) {
    setRegisteredTab({
      pageRole: command.pageRole,
      tabId,
      url: resolved.tab.url,
      title: resolved.tab.title,
    });
    registryUpdated = true;
  } else if (shouldInvalidateRegistryOnResult(result)) {
    invalidateRegisteredTab({ pageRole: command.pageRole });
    registryInvalidated = true;
  }

  logProviderCommand({
    step: "ROUTER_RESULT",
    action: command.action,
    pageRole: command.pageRole,
    data: {
      tabId,
      candidateCount,
      elapsedMs,
      success: result.success,
      errorCode: result.errorCode,
      routingSource: resolved.source,
      registryUpdated,
      registryInvalidated,
    },
  });

  const existingData =
    result.data !== undefined &&
    result.data !== null &&
    typeof result.data === "object" &&
    !Array.isArray(result.data)
      ? (result.data as Record<string, unknown>)
      : {};

  const routingMeta: Record<string, unknown> = {
    routedTabId: tabId,
    candidateCount,
    elapsedMs,
    routedPageRole: command.pageRole,
    routingSource: resolved.source,
    registryUpdated,
    registryInvalidated,
    tabCacheUpdated: registryUpdated,
    registryUsed: resolved.source === "registry",
  };

  if (resolved.previousRegistryInvalidation) {
    routingMeta.registryInvalidateReason = resolved.previousRegistryInvalidation.errorCode;
  }

  return {
    ...result,
    data: {
      ...existingData,
      ...routingMeta,
    },
  };
}
