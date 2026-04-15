/**
 * KEEPALIVE_PAGE 보조 marker / 키워드.
 */
export const keepalivePageSelectors = {
  pageMarkers: [".dashboard", ".admin-main", ".content-wrap", "body"],

  pageStrongMarkers: [".dashboard", ".admin-main", ".content-wrap"],

  pageReadySelectors: [".dashboard", ".admin-main", ".content-wrap", ".layout", "main"],

  dashboardKeywords: ["관리", "대시보드", "메인", "최근"],

  loginKeywords: ["로그인", "아이디", "비밀번호"],

  sessionExpiredKeywords: ["세션", "자동 로그아웃", "다시 로그인", "로그인이 필요", "세션이 만료"],
} as const;
