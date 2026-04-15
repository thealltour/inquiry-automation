import { ProviderMessageTypes } from "../../background/provider/providerMessageTypes.js";

/**
 * worker `apps/worker/src/types/providerActionTypes.ts` 와 동기화 유지.
 * content 번들은 worker 패키지를 직접 import 하지 않음.
 */
export const ProviderActionTypes = {
  REQUEST_SCAN_PENDING: "REQUEST_SCAN_PENDING",
  REQUEST_OPEN_TARGET: "REQUEST_OPEN_TARGET",
  REQUEST_SUBMIT_APPROVAL: "REQUEST_SUBMIT_APPROVAL",

  CONFIRM_SCAN_PENDING: "CONFIRM_SCAN_PENDING",
  CONFIRM_OPEN_TARGET: "CONFIRM_OPEN_TARGET",
  CONFIRM_FINALIZE_PAYMENT: "CONFIRM_FINALIZE_PAYMENT",

  SESSION_REFRESH: "SESSION_REFRESH",
  SESSION_KEEPALIVE: "SESSION_KEEPALIVE",

  HEALTHCHECK: "HEALTHCHECK",
} as const;

export type ProviderActionType = (typeof ProviderActionTypes)[keyof typeof ProviderActionTypes];

export const ProviderPageRoles = {
  REQUEST_PAGE: "REQUEST_PAGE",
  CONFIRM_PAGE: "CONFIRM_PAGE",
  KEEPALIVE_PAGE: "KEEPALIVE_PAGE",
} as const;

export type ProviderPageRole = (typeof ProviderPageRoles)[keyof typeof ProviderPageRoles];

export type ProviderExecutionCommand = {
  action: ProviderActionType;
  pageRole: ProviderPageRole;
  merchantId?: string;
  shopId?: string;
  targetId?: string;
  targetIds?: string[];
  /** 예: background `contentResponseTimeoutMs` — worker `providerActionTypes` 와 동기화 */
  metadata?: Record<string, unknown>;
};

export type ProviderExecutionResult = {
  success: boolean;
  shouldStop?: boolean;
  message?: string;
  errorCode?: string;
  data?: unknown;
};

export type ExecuteProviderCommandMessage = {
  type: typeof ProviderMessageTypes.EXECUTE_PROVIDER_COMMAND;
  command: ProviderExecutionCommand;
};
