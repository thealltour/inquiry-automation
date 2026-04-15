/**
 * CONFIRM_PAGE 전용 selector 후보군.
 */
export const confirmPageSelectors = {
  pageStrongMarkers: ["[data-auto='confirm-list']", ".confirm-list", ".tbl-confirm"],

  pageReadySelectors: [
    "[data-auto='confirm-list']",
    ".confirm-list",
    ".tbl-confirm tbody",
    "table tbody",
  ],

  listContainer: [
    "[data-auto='confirm-list']",
    ".confirm-list",
    ".tbl-confirm tbody",
    "table tbody",
  ],

  listRows: [
    "[data-auto='confirm-row']",
    ".confirm-row",
    "tbody tr",
    ".list-item",
  ],

  targetTextCandidates: [
    "[data-auto='target-id']",
    ".target-id",
    ".payment-id",
    ".order-id",
    "[data-col='orderNo']",
    "td",
    ".cell",
  ],

  openButtonCandidates: [
    "[data-auto='confirm-open']",
    ".btn-open",
    ".btn-detail",
    "button",
    "a",
  ],

  detailAreaSelectors: [
    "[data-auto='confirm-detail']",
    ".confirm-detail",
    ".detail-panel",
    ".detail-view",
  ],

  finalizeButtonCandidates: [
    "[data-auto='confirm-finalize']",
    ".btn-finalize",
    ".btn-complete",
    ".btn-done",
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

  successKeywords: ["완료", "처리되었습니다", "입금완료", "정상 처리"],

  pendingKeywords: ["확인대기", "입금확인", "처리대기"],

  loginKeywords: ["로그인", "아이디", "비밀번호"],

  sessionExpiredKeywords: ["세션", "자동 로그아웃", "다시 로그인", "로그인이 필요", "세션이 만료"],
} as const;
