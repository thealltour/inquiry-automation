import type { DetectedPageContext, PageContextState } from "./actionExecutorTypes.js";
import { confirmPageSelectors } from "./confirmPageSelectors.js";
import { keepalivePageSelectors } from "./keepalivePageSelectors.js";
import {
  countMatchedKeywords,
  countMatchedSelectors,
  pageHasAnyKeyword,
  safeIncludes,
} from "./domSearchUtils.js";
import { pageContextSignatures } from "./pageContextSignatures.js";
import { requestPageSelectors } from "./requestPageSelectors.js";

type RoleScore = {
  pageRole: "REQUEST_PAGE" | "CONFIRM_PAGE" | "KEEPALIVE_PAGE";
  score: number;
  reasons: string[];
};

function scoreSignature(signature: {
  urlKeywords?: readonly string[];
  titleKeywords?: readonly string[];
  bodyKeywords?: readonly string[];
  strongSelectors?: readonly string[];
  weakSelectors?: readonly string[];
}): { score: number; reasons: string[] } {
  const url = window.location.href;
  const title = document.title;
  let score = 0;
  const reasons: string[] = [];

  const urlKeywords = signature.urlKeywords ?? [];
  const urlMatchCount = urlKeywords.filter((keyword) => safeIncludes(url, keyword)).length;
  if (urlMatchCount > 0) {
    score += urlMatchCount * 3;
    reasons.push(`url:${urlMatchCount}`);
  }

  const titleKeywords = signature.titleKeywords ?? [];
  const titleMatchCount = titleKeywords.filter((keyword) => safeIncludes(title, keyword)).length;
  if (titleMatchCount > 0) {
    score += titleMatchCount * 2;
    reasons.push(`title:${titleMatchCount}`);
  }

  const bodyKeywords = signature.bodyKeywords ?? [];
  const bodyMatchCount = countMatchedKeywords(bodyKeywords);
  if (bodyMatchCount > 0) {
    score += bodyMatchCount * 2;
    reasons.push(`body:${bodyMatchCount}`);
  }

  const strongSelectors = signature.strongSelectors ?? [];
  const strongSelectorCount = countMatchedSelectors(strongSelectors);
  if (strongSelectorCount > 0) {
    score += strongSelectorCount * 4;
    reasons.push(`strongSelectors:${strongSelectorCount}`);
  }

  const weakSelectors = signature.weakSelectors ?? [];
  const weakSelectorCount = countMatchedSelectors(weakSelectors);
  if (weakSelectorCount > 0) {
    score += weakSelectorCount;
    reasons.push(`weakSelectors:${weakSelectorCount}`);
  }

  return { score, reasons };
}

function sessionExpiredBodyKeywords(): string[] {
  return [
    ...requestPageSelectors.sessionExpiredKeywords,
    ...confirmPageSelectors.sessionExpiredKeywords,
    ...keepalivePageSelectors.sessionExpiredKeywords,
  ];
}

function detectPageState(): {
  pageState: PageContextState;
  loginRequired: boolean;
  sessionExpired: boolean;
  reasons: string[];
} {
  const reasons: string[] = [];
  const loginStrong = countMatchedSelectors(pageContextSignatures.LOGIN_PAGE.strongSelectors) > 0;
  const loginBody = pageHasAnyKeyword(pageContextSignatures.LOGIN_PAGE.bodyKeywords);
  const loginDetected = loginStrong || loginBody;

  const sessionOnlyKeywords = [
    "세션",
    "자동 로그아웃",
    "다시 로그인",
    "로그인이 필요",
    "세션이 만료",
    "만료되었습니다",
  ];
  const sessionExpiredDetected = pageHasAnyKeyword(sessionOnlyKeywords);

  const loadingByDoc = document.readyState === "loading";

  const loadingByUi =
    pageHasAnyKeyword(pageContextSignatures.LOADING_STATE.bodyKeywords) ||
    countMatchedSelectors(pageContextSignatures.LOADING_STATE.selectors) > 0;

  if (loginDetected) {
    reasons.push("login-signature");
    return {
      pageState: sessionExpiredDetected ? "SESSION_EXPIRED" : "LOGIN_REQUIRED",
      loginRequired: !sessionExpiredDetected,
      sessionExpired: sessionExpiredDetected,
      reasons,
    };
  }

  if (loadingByDoc) {
    reasons.push("loading-document");
    return {
      pageState: "LOADING",
      loginRequired: false,
      sessionExpired: false,
      reasons,
    };
  }

  if (document.readyState !== "complete" && loadingByUi) {
    reasons.push("loading-interactive");
    return {
      pageState: "LOADING",
      loginRequired: false,
      sessionExpired: false,
      reasons,
    };
  }

  if (document.readyState === "complete" && loadingByUi) {
    reasons.push("loading-ui");
    return {
      pageState: "LOADING",
      loginRequired: false,
      sessionExpired: false,
      reasons,
    };
  }

  return {
    pageState: "READY",
    loginRequired: false,
    sessionExpired: false,
    reasons,
  };
}

/**
 * URL·title·본문·selector 점수 + 로그인/로딩 상태를 종합해 문맥 판별.
 */
export function detectPageContext(): DetectedPageContext {
  const url = window.location.href;
  const title = document.title;
  const readyState = document.readyState;

  const requestScore = scoreSignature(pageContextSignatures.REQUEST_PAGE);
  const confirmScore = scoreSignature(pageContextSignatures.CONFIRM_PAGE);
  const keepaliveScore = scoreSignature(pageContextSignatures.KEEPALIVE_PAGE);
  const stateInfo = detectPageState();

  const candidates: RoleScore[] = [
    { pageRole: "REQUEST_PAGE", ...requestScore },
    { pageRole: "CONFIRM_PAGE", ...confirmScore },
    { pageRole: "KEEPALIVE_PAGE", ...keepaliveScore },
  ].sort((a, b) => b.score - a.score);

  const top = candidates[0];
  const second = candidates[1];

  let confidence =
    top.score <= 0
      ? 0
      : second.score === 0
        ? Math.min(1, top.score / 10)
        : Math.max(0, Math.min(1, (top.score - second.score + top.score) / 20));
  confidence = Math.round(Math.max(0, Math.min(1, confidence)) * 100) / 100;

  const role = top.score > 0 ? top.pageRole : ("UNKNOWN" as const);

  const sessionFromBody = pageHasAnyKeyword(sessionExpiredBodyKeywords());

  let pageState: PageContextState = stateInfo.pageState;
  if (stateInfo.pageState === "READY" && role === "UNKNOWN" && top.score <= 0) {
    pageState = "UNKNOWN";
  }

  const roleReasons =
    top.score > 0 ? top.reasons.map((reason) => `${top.pageRole}:${reason}`) : ["role:unclassified(score=0)"];

  const reasons = [...stateInfo.reasons, ...roleReasons].slice(0, 8);

  return {
    pageRole: role,
    pageState,
    url,
    title,
    readyState,
    sessionExpired: stateInfo.sessionExpired || sessionFromBody,
    loginRequired: stateInfo.loginRequired,
    confidence,
    reasons,
  };
}
