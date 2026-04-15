export type BridgeStatus = "success" | "fail" | "aborted";

export interface WsExecuteCommand {
  type: "execute";
  requestId: string;
  agentId: string;
  siteType?: string;
  traceId?: string;
  payload?: Record<string, unknown>;
}
