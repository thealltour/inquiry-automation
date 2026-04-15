export type BridgeStatus = "success" | "fail" | "aborted";

/** extension → server */
export interface WsRegisterMessage {
  type: "register";
  agentId: string;
  token?: string;
}

export interface WsHeartbeatMessage {
  type: "heartbeat";
  agentId: string;
}

export interface WsExecuteResultMessage {
  type: "execute_result";
  requestId: string;
  ok: true;
  status: BridgeStatus;
  message?: string;
  metadata?: Record<string, unknown>;
}

export interface WsExecuteErrorMessage {
  type: "execute_error";
  requestId: string;
  ok: false;
  message?: string;
}

export type WsClientToServerMessage =
  | WsRegisterMessage
  | WsHeartbeatMessage
  | WsExecuteResultMessage
  | WsExecuteErrorMessage;

/** server → extension */
export interface WsExecuteCommand {
  type: "execute";
  requestId: string;
  agentId: string;
  siteType?: string;
  traceId?: string;
  payload?: Record<string, unknown>;
}
