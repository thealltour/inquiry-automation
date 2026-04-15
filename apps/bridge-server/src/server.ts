import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import type { BridgeServerConfig } from "./config";
import { log } from "./logger";
import { handleExecutePost } from "./routes/executeRoute";
import { sendHealth } from "./routes/healthRoute";
import { sendSessions } from "./routes/sessionsRoute";
import { ConnectionRegistry } from "./ws/connectionRegistry";
import { RequestBroker } from "./ws/requestBroker";
import { attachWebSocketServer } from "./ws/createWsServer";

function parseAuth(req: IncomingMessage, expectedToken: string | undefined): boolean {
  if (!expectedToken) return true;
  const h = req.headers.authorization;
  if (!h || !h.startsWith("Bearer ")) return false;
  return h.slice("Bearer ".length).trim() === expectedToken;
}

export function createBridgeHttpServer(config: BridgeServerConfig): {
  registry: ConnectionRegistry;
  broker: RequestBroker;
  listen: (port: number, host: string, cb: () => void) => void;
} {
  const registry = new ConnectionRegistry();
  const broker = new RequestBroker();

  const server = createServer(async (req, res) => {
    try {
      await dispatch(req, res, config, registry, broker);
    } catch (e) {
      log("http handler error", e);
      res.statusCode = 500;
      res.setHeader("Content-Type", "application/json");
      res.end(JSON.stringify({ ok: false, message: "Internal server error" }));
    }
  });

  attachWebSocketServer(server, config, registry, broker);

  return {
    registry,
    broker,
    listen(port: number, host: string, cb: () => void) {
      server.listen(port, host, cb);
    },
  };
}

async function dispatch(
  req: IncomingMessage,
  res: ServerResponse,
  config: BridgeServerConfig,
  registry: ConnectionRegistry,
  broker: RequestBroker
): Promise<void> {
  const url = req.url?.split("?")[0] ?? "/";
  const method = req.method ?? "GET";

  if (method === "GET" && (url === "/health" || url === "/")) {
    sendHealth(res);
    return;
  }

  if (method === "GET" && url === "/sessions") {
    if (!parseAuth(req, config.bridgeToken)) {
      res.statusCode = 401;
      res.setHeader("Content-Type", "application/json");
      res.end(JSON.stringify({ ok: false, message: "Unauthorized" }));
      return;
    }
    sendSessions(res, registry);
    return;
  }

  if (method === "POST" && url === "/execute") {
    await handleExecutePost(req, res, { config, registry, broker });
    return;
  }

  res.statusCode = 404;
  res.setHeader("Content-Type", "application/json");
  res.end(JSON.stringify({ ok: false, message: "Not found" }));
}
