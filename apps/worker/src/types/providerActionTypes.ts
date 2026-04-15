/**
 * worker / provider / extension 공통 action 명세.
 * 문자열 난립 금지 — 여기 정의된 값만 사용.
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

/** pageRole 비교 단일 소스 */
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
  /**
   * extension background 라우터 등에서 사용 가능한 옵션.
   * 예: `contentResponseTimeoutMs` — content `sendMessage` 응답 상한(ms).
   */
  metadata?: Record<string, unknown>;
};

/**
 * extension/provider → worker `normalizeProviderResponse` 와 동일 계약.
 * `data` 에는 라우팅 메타(routedTabId, candidateCount 등), detector 진단(pageState, confidence, reasons),
 * HEALTHCHECK 시 snapshot 일부 등이 올 수 있음(필드 고정 아님).
 */
export type ProviderExecutionResult = {
  success: boolean;
  shouldStop?: boolean;
  message?: string;
  errorCode?: string;
  data?: unknown;
};
