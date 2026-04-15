/**
 * background 라우팅 로그 — tabId·url·candidateCount 정도만 (payload/민감정보 덤프 금지).
 *
 * 권장 `step` 값: ROUTER_START, RUNTIME_GATE, REGISTRY_HIT, REGISTRY_MISS,
 * REGISTRY_INVALIDATED, FALLBACK_SCAN, TAB_SELECTED_FROM_REGISTRY, TAB_SELECTED_FROM_SCAN,
 * MULTIPLE_MATCHING_TABS, TAB_RESOLVE_FAILED, SCRIPT_INJECT_FAILED, ROUTER_RESULT.
 */
export function logProviderCommand(params: {
  step: string;
  pageRole?: string;
  action?: string;
  message?: string;
  data?: Record<string, unknown>;
}): void {
  const line = JSON.stringify({
    scope: "PROVIDER_COMMAND_ROUTER",
    step: params.step,
    pageRole: params.pageRole,
    action: params.action,
    message: params.message,
    data: params.data,
    ts: new Date().toISOString(),
  });
  console.log(line);
}
