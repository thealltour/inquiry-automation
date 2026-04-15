import type { ProviderPageRole } from "./providerContract.js";

function safeIncludes(value: string | undefined, keyword: string): boolean {
  return !!value && value.toLowerCase().includes(keyword.toLowerCase());
}

/** myshop 관련 탭만 후보로 제한 */
export function isAllowedSellerUrl(url: string | undefined): boolean {
  if (!url) return false;
  return /naver\.com|smartstore|127\.0\.0\.1|localhost/i.test(url);
}

export function tabMatchesPageRole(tab: chrome.tabs.Tab, pageRole: ProviderPageRole): boolean {
  const url = tab.url || "";
  const title = tab.title || "";

  switch (pageRole) {
    case "REQUEST_PAGE":
      return safeIncludes(url, "request") || safeIncludes(title, "입금요청");
    case "CONFIRM_PAGE":
      return safeIncludes(url, "confirm") || safeIncludes(title, "입금확인");
    case "KEEPALIVE_PAGE":
      return (
        safeIncludes(url, "dashboard") ||
        safeIncludes(url, "main") ||
        safeIncludes(title, "관리")
      );
    default:
      return false;
  }
}
