import type { ServerResponse } from "node:http";
import type { ConnectionRegistry } from "../ws/connectionRegistry";

export function sendSessions(res: ServerResponse, registry: ConnectionRegistry): void {
  const sessions = registry.listSessions();
  res.statusCode = 200;
  res.setHeader("Content-Type", "application/json");
  res.end(JSON.stringify({ ok: true, sessions }));
}
