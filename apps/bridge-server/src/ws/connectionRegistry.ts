import type { WebSocket } from "ws";

export interface SessionInfo {
  agentId: string;
  connectedAt: string;
}

/**
 * `agentId` → WebSocket (extension 세션 1개)
 */
export class ConnectionRegistry {
  private readonly sockets = new Map<string, WebSocket>();
  private readonly connectedAt = new Map<string, string>();

  register(agentId: string, socket: WebSocket): void {
    const existing = this.sockets.get(agentId);
    if (existing && existing !== socket) {
      try {
        existing.close(4000, "replaced");
      } catch {
        /* ignore */
      }
    }
    this.sockets.set(agentId, socket);
    this.connectedAt.set(agentId, new Date().toISOString());
  }

  unregister(agentId: string, socket?: WebSocket): void {
    const cur = this.sockets.get(agentId);
    if (socket === undefined || cur === socket) {
      this.sockets.delete(agentId);
      this.connectedAt.delete(agentId);
    }
  }

  get(agentId: string): WebSocket | undefined {
    return this.sockets.get(agentId);
  }

  listSessions(): SessionInfo[] {
    const out: SessionInfo[] = [];
    for (const agentId of this.sockets.keys()) {
      out.push({
        agentId,
        connectedAt: this.connectedAt.get(agentId) ?? "",
      });
    }
    return out;
  }
}
