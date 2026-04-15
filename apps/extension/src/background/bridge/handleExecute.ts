import type { WsExecuteCommand } from "../ws/messageTypes.js";
import { runSiteExecute } from "../executors/executorRegistry.js";

export async function handleExecuteCommand(
  msg: WsExecuteCommand,
  reply: (m: Record<string, unknown>) => void
): Promise<void> {
  try {
    const r = await runSiteExecute(msg.siteType, msg.payload);
    reply({
      type: "execute_result",
      requestId: msg.requestId,
      ok: true,
      status: r.status,
      message: r.message,
      ...(r.metadata ? { metadata: r.metadata } : {}),
    });
  } catch (e) {
    reply({
      type: "execute_error",
      requestId: msg.requestId,
      ok: false,
      message: e instanceof Error ? e.message : String(e),
    });
  }
}
