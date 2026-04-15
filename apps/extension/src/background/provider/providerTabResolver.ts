import type { ProviderPageRole } from "./providerContract.js";
import { logProviderCommand } from "./providerCommandLogger.js";
import { getRegisteredTab, invalidateRegisteredTab } from "./providerTabRegistry.js";
import { validateRegisteredTab } from "./providerTabHealth.js";
import { isAllowedSellerUrl, tabMatchesPageRole } from "./providerTabMatch.js";

export type TabResolveOk = {
  ok: true;
  source: "registry" | "scan";
  tab: chrome.tabs.Tab;
  candidates: chrome.tabs.Tab[];
  /** registry 후보가 무효화된 뒤 스캔으로 선택된 경우 */
  previousRegistryInvalidation?: { errorCode: string; tabId: number };
};

export type TabResolveFail = {
  ok: false;
  errorCode: "TAB_NOT_FOUND";
  message: string;
};

async function scanTabsForPageRole(pageRole: ProviderPageRole): Promise<chrome.tabs.Tab[]> {
  const tabs = await chrome.tabs.query({});
  return tabs.filter((tab) => {
    if (tab.id == null) return false;
    if (!isAllowedSellerUrl(tab.url)) return false;
    return tabMatchesPageRole(tab, pageRole);
  });
}

export async function resolveTabForPageRole(pageRole: ProviderPageRole): Promise<TabResolveOk | TabResolveFail> {
  let previousRegistryInvalidation: { errorCode: string; tabId: number } | undefined;

  const registered = getRegisteredTab(pageRole);

  if (registered) {
    logProviderCommand({
      step: "REGISTRY_HIT",
      pageRole,
      data: { tabId: registered.tabId, lastSuccessAt: registered.lastSuccessAt },
    });

    const validated = await validateRegisteredTab({ pageRole, tabId: registered.tabId });

    if (validated.ok) {
      return {
        ok: true,
        source: "registry",
        tab: validated.tab,
        candidates: [validated.tab],
      };
    }

    logProviderCommand({
      step: "REGISTRY_INVALIDATED",
      pageRole,
      message: validated.message,
      data: { tabId: registered.tabId, errorCode: validated.errorCode },
    });

    invalidateRegisteredTab({ pageRole });
    previousRegistryInvalidation = { errorCode: validated.errorCode, tabId: registered.tabId };
  } else {
    logProviderCommand({ step: "REGISTRY_MISS", pageRole });
  }

  logProviderCommand({ step: "FALLBACK_SCAN", pageRole });

  const candidates = await scanTabsForPageRole(pageRole);

  if (candidates.length === 0) {
    return {
      ok: false,
      errorCode: "TAB_NOT_FOUND",
      message: `No tab found for pageRole ${pageRole}`,
    };
  }

  if (candidates.length > 1) {
    logProviderCommand({
      step: "MULTIPLE_MATCHING_TABS",
      pageRole,
      message: "Multiple matching tabs; using active-or-first policy",
      data: { candidateCount: candidates.length },
    });
  }

  const activeCandidate = candidates.find((tab) => tab.active) ?? candidates[0];

  return {
    ok: true,
    source: "scan",
    tab: activeCandidate,
    candidates,
    ...(previousRegistryInvalidation && { previousRegistryInvalidation }),
  };
}
