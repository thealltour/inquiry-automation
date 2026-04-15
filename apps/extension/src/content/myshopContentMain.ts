import { executeFlow } from "./flows/executeFlow.js";
import type { MyshopRunFlowMessage } from "../background/executors/tabFlowMessages.js";
import type { ExecuteProviderCommandMessage } from "./actions/contractTypes.js";
import { ProviderMessageTypes } from "../background/provider/providerMessageTypes.js";
import { executeProviderCommand } from "./actions/executeProviderCommand.js";

const ONCE = "__ciMyshopFlowInjected";
const g = globalThis as unknown as Record<string, boolean>;

if (!g[ONCE]) {
  g[ONCE] = true;

  chrome.runtime.onMessage.addListener((msg: unknown, _sender, sendResponse) => {
    const execMsg = msg as ExecuteProviderCommandMessage;
    if (execMsg?.type === ProviderMessageTypes.EXECUTE_PROVIDER_COMMAND) {
      void executeProviderCommand(execMsg.command)
        .then((result) => {
          sendResponse(result);
        })
        .catch((e: unknown) => {
          sendResponse({
            success: false,
            message: e instanceof Error ? e.message : String(e),
            errorCode: "UNKNOWN_ERROR",
          });
        });
      return true;
    }

    const m = msg as MyshopRunFlowMessage;
    if (!m || m.type !== "MYSHOP_RUN_FLOW") return;

    void (async () => {
      try {
        const result = await executeFlow(document, m.flow, m.options ?? {});
        sendResponse({ ok: true as const, result });
      } catch (e) {
        sendResponse({
          ok: false as const,
          error: e instanceof Error ? e.message : String(e),
        });
      }
    })();

    return true;
  });
}
