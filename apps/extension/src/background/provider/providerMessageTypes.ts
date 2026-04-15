import type { ProviderExecutionCommand, ProviderExecutionResult } from "./providerContract.js";

export const ProviderMessageTypes = {
  EXECUTE_PROVIDER_COMMAND: "EXECUTE_PROVIDER_COMMAND",
} as const;

export type ExecuteProviderCommandMessage = {
  type: typeof ProviderMessageTypes.EXECUTE_PROVIDER_COMMAND;
  command: ProviderExecutionCommand;
};

export type ExecuteProviderCommandResponse = ProviderExecutionResult;

/** popup / 내부 디버그용 — background 단일 라우터 진입 */
export const ProviderRouterMessageTypes = {
  ROUTE_PROVIDER_COMMAND: "ROUTE_PROVIDER_COMMAND",
} as const;

export type RouteProviderCommandMessage = {
  type: typeof ProviderRouterMessageTypes.ROUTE_PROVIDER_COMMAND;
  command: ProviderExecutionCommand;
};
