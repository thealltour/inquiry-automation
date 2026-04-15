import type { ProviderPageRole } from "./providerContract.js";
import { isAllowedSellerUrl, tabMatchesPageRole } from "./providerTabMatch.js";

export async function getTabByIdSafe(tabId: number): Promise<
  | { ok: true; tab: chrome.tabs.Tab }
  | { ok: false; errorCode: "TAB_STALE"; message: string }
> {
  try {
    const tab = await chrome.tabs.get(tabId);
    return { ok: true, tab };
  } catch {
    return {
      ok: false,
      errorCode: "TAB_STALE",
      message: `Tab ${tabId} is no longer available`,
    };
  }
}

export async function validateRegisteredTab(params: {
  pageRole: ProviderPageRole;
  tabId: number;
}): Promise<
  | { ok: true; tab: chrome.tabs.Tab }
  | { ok: false; errorCode: "TAB_STALE" | "TAB_URL_CHANGED"; message: string; tab?: chrome.tabs.Tab }
> {
  const resolved = await getTabByIdSafe(params.tabId);

  if (!resolved.ok) {
    return resolved;
  }

  const tab = resolved.tab;

  if (tab.discarded === true) {
    return {
      ok: false,
      errorCode: "TAB_STALE",
      message: `Tab ${params.tabId} is discarded`,
      tab,
    };
  }

  if (!tab.id || !tab.url) {
    return {
      ok: false,
      errorCode: "TAB_STALE",
      message: `Tab ${params.tabId} is missing required fields`,
      tab,
    };
  }

  if (!isAllowedSellerUrl(tab.url)) {
    return {
      ok: false,
      errorCode: "TAB_URL_CHANGED",
      message: `Tab ${params.tabId} URL no longer in allowed seller scope`,
      tab,
    };
  }

  if (!tabMatchesPageRole(tab, params.pageRole)) {
    return {
      ok: false,
      errorCode: "TAB_URL_CHANGED",
      message: `Tab ${params.tabId} no longer matches ${params.pageRole}`,
      tab,
    };
  }

  return { ok: true, tab };
}
