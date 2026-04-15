import type { BridgeExecuteResponse } from "../routes/executeTypes";

interface Pending {
  resolve: (v: BridgeExecuteResponse) => void;
  timer: ReturnType<typeof setTimeout>;
}

/**
 * HTTP `/execute` 와 extension `execute_result` / `execute_error` 를 `requestId` 로 상관.
 */
export class RequestBroker {
  private readonly pending = new Map<string, Pending>();

  waitFor(requestId: string, timeoutMs: number): Promise<BridgeExecuteResponse> {
    return new Promise((resolve) => {
      const timer = setTimeout(() => {
        this.pending.delete(requestId);
        resolve({ ok: false, message: "Bridge execute timeout" });
      }, timeoutMs);
      this.pending.set(requestId, { resolve, timer });
    });
  }

  resolve(requestId: string, result: BridgeExecuteResponse): void {
    const p = this.pending.get(requestId);
    if (!p) return;
    clearTimeout(p.timer);
    this.pending.delete(requestId);
    p.resolve(result);
  }
}
