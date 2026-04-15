export interface BridgeServerConfig {
  port: number;
  /** 설정 시 `Authorization: Bearer` 및 extension `register.token` 과 일치해야 함 */
  bridgeToken: string | undefined;
  /** HTTP `POST /execute` 가 extension 응답을 기다리는 최대 시간(ms) */
  defaultExecuteTimeoutMs: number;
}

export function loadConfig(): BridgeServerConfig {
  const port = Number.parseInt(process.env.BRIDGE_SERVER_PORT ?? process.env.PORT ?? "3020", 10);
  const tokenRaw = process.env.BRIDGE_TOKEN;
  const bridgeToken =
    tokenRaw !== undefined && String(tokenRaw).trim() !== "" ? String(tokenRaw).trim() : undefined;
  const defaultExecuteTimeoutMs = Number.parseInt(
    process.env.BRIDGE_EXECUTE_TIMEOUT_MS ?? "30000",
    10
  );
  return {
    port: Number.isFinite(port) && port > 0 ? port : 3020,
    bridgeToken,
    defaultExecuteTimeoutMs:
      Number.isFinite(defaultExecuteTimeoutMs) && defaultExecuteTimeoutMs > 0
        ? defaultExecuteTimeoutMs
        : 30_000,
  };
}
