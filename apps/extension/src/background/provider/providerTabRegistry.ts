import type { ProviderPageRole } from "./providerContract.js";

export type RegisteredTabInfo = {
  tabId: number;
  pageRole: ProviderPageRole;
  url?: string;
  title?: string;
  lastSuccessAt: number;
  lastSeenAt: number;
};

const pageRoleRegistry = new Map<ProviderPageRole, RegisteredTabInfo>();

export function getRegisteredTab(pageRole: ProviderPageRole): RegisteredTabInfo | null {
  return pageRoleRegistry.get(pageRole) ?? null;
}

export function setRegisteredTab(params: {
  pageRole: ProviderPageRole;
  tabId: number;
  url?: string;
  title?: string;
}): void {
  const now = Date.now();
  pageRoleRegistry.set(params.pageRole, {
    tabId: params.tabId,
    pageRole: params.pageRole,
    url: params.url,
    title: params.title,
    lastSuccessAt: now,
    lastSeenAt: now,
  });
}

export function touchRegisteredTab(params: {
  pageRole: ProviderPageRole;
  tabId: number;
  url?: string;
  title?: string;
}): void {
  const existing = pageRoleRegistry.get(params.pageRole);

  if (!existing || existing.tabId !== params.tabId) {
    setRegisteredTab(params);
    return;
  }

  existing.lastSeenAt = Date.now();
  existing.url = params.url ?? existing.url;
  existing.title = params.title ?? existing.title;
  pageRoleRegistry.set(params.pageRole, existing);
}

export function invalidateRegisteredTab(params: { pageRole: ProviderPageRole }): void {
  pageRoleRegistry.delete(params.pageRole);
}

export function invalidateRegisteredTabByTabId(tabId: number): void {
  for (const [pageRole, info] of pageRoleRegistry.entries()) {
    if (info.tabId === tabId) {
      pageRoleRegistry.delete(pageRole);
    }
  }
}

export function listRegisteredTabs(): RegisteredTabInfo[] {
  return Array.from(pageRoleRegistry.values());
}
