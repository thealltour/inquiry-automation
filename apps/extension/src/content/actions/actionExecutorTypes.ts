import type {
  ProviderExecutionCommand,
  ProviderExecutionResult,
  ProviderPageRole,
} from "./contractTypes.js";

/** content 기준 문서·세션 준비 상태 (탭 라우팅과 독립) */
export type PageContextState =
  | "READY"
  | "LOGIN_REQUIRED"
  | "SESSION_EXPIRED"
  | "LOADING"
  | "UNKNOWN";

export type DetectedPageContext = {
  pageRole: ProviderPageRole | "UNKNOWN";
  pageState: PageContextState;
  url: string;
  title?: string;
  readyState?: DocumentReadyState;
  /** 세션 만료/재로그인 유도 본문 여부 */
  sessionExpired?: boolean;
  /** 로그인 폼 등 로그인 필요 화면 */
  loginRequired?: boolean;
  /** 0~1, role 점수 기반 */
  confidence?: number;
  /** 진단 근거 토큰(민감정보 없음) */
  reasons?: string[];
};

export type ExecutorContext = {
  command: ProviderExecutionCommand;
  pageContext: DetectedPageContext;
};

export type PageExecutor = (context: ExecutorContext) => Promise<ProviderExecutionResult>;
