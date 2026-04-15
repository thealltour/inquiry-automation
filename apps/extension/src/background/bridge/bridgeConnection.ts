import type { WsExecuteCommand } from "../ws/messageTypes.js";

export interface BridgeConnectionOptions {
  wsUrl: string;
  agentId: string;
  token?: string;
  onExecute: (msg: WsExecuteCommand, reply: (m: Record<string, unknown>) => void) => Promise<void>;
}

const HEARTBEAT_MS = 25_000;

export class BridgeConnection {
  private ws: WebSocket | null = null;
  private heartbeatTimer: number | undefined;

  constructor(private readonly opts: BridgeConnectionOptions) {}

  private send(obj: Record<string, unknown>): void {
    if (this.ws?.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(obj));
    }
  }

  async connect(): Promise<void> {
    return new Promise((resolve, reject) => {
      const socket = new WebSocket(this.opts.wsUrl);
      this.ws = socket;

      socket.addEventListener("open", () => {
        this.send({
          type: "register",
          agentId: this.opts.agentId,
          ...(this.opts.token ? { token: this.opts.token } : {}),
        });
        this.heartbeatTimer = globalThis.setInterval(() => {
          this.send({ type: "heartbeat", agentId: this.opts.agentId });
        }, HEARTBEAT_MS) as unknown as number;
        resolve();
      });

      socket.addEventListener("error", () => {
        reject(new Error("WebSocket error"));
      });

      socket.addEventListener("message", async (ev) => {
        let data: unknown;
        try {
          data = JSON.parse(String(ev.data));
        } catch {
          return;
        }
        if (!data || typeof data !== "object") return;
        const m = data as Record<string, unknown>;
        if (m.type === "execute") {
          const cmd = m as unknown as WsExecuteCommand;
          await this.opts.onExecute(cmd, (replyMsg) => this.send(replyMsg));
        }
      });

      socket.addEventListener("close", () => {
        if (this.heartbeatTimer) globalThis.clearInterval(this.heartbeatTimer);
        this.heartbeatTimer = undefined;
        this.ws = null;
      });
    });
  }
}
