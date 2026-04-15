/**
 * REQUEST_PAGE 전용 selector 후보군.
 * 실제 myshop DOM 반영 시 이 파일만 조정하면 됨.
 */
export const requestPageSelectors = {
  pageMarkers: ["h1", ".page-title", ".content-title"],

  pageStrongMarkers: ["[data-auto='request-list']", ".request-list", ".tbl-request"],

  pageReadySelectors: [
    "[data-auto='request-list']",
    ".request-list",
    ".tbl-request tbody",
    "table tbody",
  ],

  listContainer: [
    "[data-auto='request-list']",
    ".request-list",
    ".tbl-request tbody",
    "table tbody",
  ],

  listRows: [
    "[data-auto='request-row']",
    ".request-row",
    "tbody tr",
    ".list-item",
  ],

  targetTextCandidates: [
    "[data-auto='target-id']",
    ".target-id",
    ".order-id",
    ".request-id",
    "[data-col='orderNo']",
    "td",
    ".cell",
  ],

  openButtonCandidates: [
    "[data-auto='request-open']",
    ".btn-open",
    ".btn-detail",
    "button",
    "a",
  ],

  detailAreaSelectors: [
    "[data-auto='request-detail']",
    ".request-detail",
    ".detail-panel",
    ".detail-view",
  ],

  approveButtonCandidates: [
    "[data-auto='request-approve']",
    ".btn-approve",
    ".btn-confirm",
    ".btn-primary",
    "button",
  ],

  confirmModalCandidates: ["[role='dialog']", ".modal", ".popup", ".confirm-dialog"],

  confirmButtonCandidates: [
    "[data-auto='confirm-ok']",
    ".btn-ok",
    ".btn-confirm",
    ".btn-primary",
    "button",
  ],

  secondConfirmButtonCandidates: [
    "[data-auto='confirm-final']",
    ".btn-final-confirm",
    ".btn-submit",
    ".btn-danger",
  ],

  successKeywords: ["완료", "처리되었습니다", "승인되었습니다"],

  pendingKeywords: ["대기", "요청", "입금요청", "승인대기"],

  loginKeywords: ["로그인", "아이디", "비밀번호"],

  sessionExpiredKeywords: ["세션", "자동 로그아웃", "다시 로그인", "로그인이 필요", "세션이 만료"],
} as const;
