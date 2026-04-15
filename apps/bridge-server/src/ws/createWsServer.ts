import type { IncomingMessage } from "node:http";
import type { Server as HttpServer } from "node:http";
import { WebSocketServer, type RawData, type WebSocket } from "ws";
import type { BridgeServerConfig } from "../config";
import { log } from "../logger";
import type { ConnectionRegistry } from "./connectionRegistry";
import type { RequestBroker } from "./requestBroker";
import type { BridgeExecuteResponse } from "../routes/executeTypes";
import type { WsClientToServerMessage } from "./messageTypes";

const wsAgent = new WeakMap<WebSocket, string>();

function parseMessage(data: RawData): WsClientToServerMessage | null {
  try {
    const msg = JSON.parse(String(data)) as unknown;
    if (!msg || typeof msg !== "object") return null;
    return msg as WsClientToServerMessage;
  } catch {
    return null;
  }
}

function verifyRegisterToken(
  msg: Extract<WsClientToServerMessage, { type: "register" }>,
  config: BridgeServerConfig
): boolean {
  if (!config.bridgeToken) return true;
  return msg.token === config.bridgeToken;
}

export function attachWebSocketServer(
  httpServer: HttpServer,
  config: BridgeServerConfig,
  registry: ConnectionRegistry,
  broker: RequestBroker
): WebSocketServer {
  const wss = new WebSocketServer({ noServer: true });

  httpServer.on("upgrade", (req: IncomingMessage, socket, head) => {
    const path = req.url?.split("?")[0] ?? "";
    if (path !== "/ws") {
      socket.destroy();
      return;
    }
    wss.handleUpgrade(req, socket, head, (ws) => {
      wss.emit("connection", ws, req);
    });
  });

  wss.on("connection", (ws: WebSocket) => {
    log("websocket client connected");

    ws.on("message", (data) => {
      const msg = parseMessage(data);
      if (!msg || typeof msg !== "object" || !("type" in msg)) return;

      if (msg.type === "register") {
        if (!verifyRegisterToken(msg, config)) {
          log(`register rejected agentId=${msg.agentId}`);
          ws.send(JSON.stringify({ type: "error", message: "Invalid token" }));
          ws.close(4401, "Unauthorized");
          return;
        }
        registry.register(msg.agentId, ws);
        wsAgent.set(ws, msg.agentId);
        log(`register ok agentId=${msg.agentId}`);
        ws.send(JSON.stringify({ type: "registered", agentId: msg.agentId }));
        return;
      }

      if (msg.type === "heartbeat") {
        return;
      }

      if (msg.type === "execute_result") {
        const r: BridgeExecuteResponse = {
          ok: true,
          status: msg.status,
          message: msg.message,
          ...(msg.metadata ? { metadata: msg.metadata } : {}),
        };
        broker.resolve(msg.requestId, r);
        return;
      }

      if (msg.type === "execute_error") {
        broker.resolve(msg.requestId, {
          ok: false,
          message: msg.message ?? "Extension reported error",
        });
        return;
      }
    });

    ws.on("close", () => {
      const ag = wsAgent.get(ws);
      if (ag) {
        registry.unregister(ag, ws);
        wsAgent.delete(ws);
        log(`websocket closed agentId=${ag}`);
      }
    });

    ws.on("error", (err) => {
      log("websocket error", err);
    });
  });

  return wss;
}
