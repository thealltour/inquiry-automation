/**
 * URL·title·본문·selector 기반 페이지 시그니처.
 * 실제 myshop DOM/URL 확정 시 이 파일만 조정.
 */
export const pageContextSignatures = {
  REQUEST_PAGE: {
    urlKeywords: ["request", "deposit-request", "payment-request"],
    titleKeywords: ["입금요청", "요청", "승인대기"],
    bodyKeywords: ["입금요청", "승인대기", "요청목록", "대기건"],
    strongSelectors: ["[data-auto='request-list']", ".request-list", ".tbl-request"],
    weakSelectors: ["table tbody", ".list-item", ".btn-approve"],
  },

  CONFIRM_PAGE: {
    urlKeywords: ["confirm", "deposit-confirm", "payment-confirm"],
    titleKeywords: ["입금확인", "확인대기", "완료처리"],
    bodyKeywords: ["입금확인", "확인대기", "처리대기", "완료처리"],
    strongSelectors: ["[data-auto='confirm-list']", ".confirm-list", ".tbl-confirm"],
    weakSelectors: ["table tbody", ".list-item", ".btn-finalize", ".btn-complete"],
  },

  KEEPALIVE_PAGE: {
    urlKeywords: ["dashboard", "main", "home", "admin"],
    titleKeywords: ["관리", "대시보드", "메인"],
    bodyKeywords: ["관리", "대시보드", "메인", "최근 작업"],
    strongSelectors: [".dashboard", ".admin-main", ".content-wrap"],
    weakSelectors: ["body", ".layout", ".container"],
  },

  LOGIN_PAGE: {
    urlKeywords: ["login", "signin", "auth", "nidlogin"],
    titleKeywords: ["로그인", "sign in", "인증"],
    bodyKeywords: ["다시 로그인", "세션이 만료", "자동 로그아웃", "로그인이 필요"],
    strongSelectors: [
      "input[type='password']",
      "form button[type='submit']",
      ".login-form",
      "#pw",
      "#id",
    ],
    weakSelectors: ["form", "input[name='id']", "input[name='password']"],
  },

  LOADING_STATE: {
    bodyKeywords: ["로딩중", "loading", "please wait", "불러오는 중"],
    selectors: [".loading", ".spinner", "[aria-busy='true']", "[data-loading='true']"],
  },
} as const;
