import { randomUUID } from "node:crypto";
import type { IncomingMessage, ServerResponse } from "node:http";
import { log } from "../logger";
import type { BridgeServerConfig } from "../config";
import type { ConnectionRegistry } from "../ws/connectionRegistry";
import type { RequestBroker } from "../ws/requestBroker";
import type { WsExecuteCommand } from "../ws/messageTypes";
import type { HttpExecuteBody } from "./executeTypes";

function readBody(req: IncomingMessage): Promise<string> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    req.on("data", (c) => chunks.push(Buffer.isBuffer(c) ? c : Buffer.from(c)));
    req.on("end", () => resolve(Buffer.concat(chunks).toString("utf8")));
    req.on("error", reject);
  });
}

function parseAuth(req: IncomingMessage, expectedToken: string | undefined): boolean {
  if (!expectedToken) return true;
  const h = req.headers.authorization;
  if (!h || !h.startsWith("Bearer ")) return false;
  return h.slice("Bearer ".length).trim() === expectedToken;
}

function sendJson(res: ServerResponse, status: number, body: unknown): void {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json");
  res.end(JSON.stringify(body));
}

export async function handleExecutePost(
  req: IncomingMessage,
  res: ServerResponse,
  deps: {
    config: BridgeServerConfig;
    registry: ConnectionRegistry;
    broker: RequestBroker;
  }
): Promise<void> {
  if (!parseAuth(req, deps.config.bridgeToken)) {
    sendJson(res, 401, { ok: false, message: "Unauthorized" });
    return;
  }

  let bodyText: string;
  try {
    bodyText = await readBody(req);
  } catch {
    sendJson(res, 400, { ok: false, message: "Failed to read body" });
    return;
  }

  let body: HttpExecuteBody;
  try {
    body = JSON.parse(bodyText) as HttpExecuteBody;
  } catch {
    sendJson(res, 400, { ok: false, message: "Invalid JSON" });
    return;
  }

  const agentId = body.meta?.agentId?.trim();
  if (!agentId) {
    sendJson(res, 400, { ok: false, message: "meta.agentId is required" });
    return;
  }

  const socket = deps.registry.get(agentId);
  if (!socket || socket.readyState !== 1 /* OPEN */) {
    log(`execute no session agentId=${agentId} jobId=${body.jobId}`);
    sendJson(res, 200, { ok: false, message: "No active session for agentId" });
    return;
  }

  const requestId = randomUUID();
  const timeoutMs = body.timeoutMs ?? deps.config.defaultExecuteTimeoutMs;

  const waitPromise = deps.broker.waitFor(requestId, timeoutMs);

  const cmd: WsExecuteCommand = {
    type: "execute",
    requestId,
    agentId,
    siteType: body.siteType,
    traceId: body.traceId,
    payload: body.payload,
  };

  log(`execute dispatch requestId=${requestId} agentId=${agentId} traceId=${body.traceId ?? ""} jobId=${body.jobId}`);

  try {
    socket.send(JSON.stringify(cmd));
  } catch (e) {
    log(`execute send failed requestId=${requestId}`, e);
    sendJson(res, 200, { ok: false, message: "Failed to send execute to extension" });
    return;
  }

  const result = await waitPromise;
  log(`execute done requestId=${requestId} ok=${result.ok} status=${"status" in result ? result.status : "n/a"}`);
  sendJson(res, 200, result);
}
