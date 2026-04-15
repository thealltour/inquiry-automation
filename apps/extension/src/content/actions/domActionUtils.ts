import {
  isElementVisible,
  safeClick,
  sleep,
  waitForSelector,
} from "../../background/dom/domUtils.js";

export { sleep };

export async function waitForSelectorSafe(
  selector: string,
  timeoutMs = 5000
): Promise<Element | null> {
  const startedAt = Date.now();
  while (Date.now() - startedAt < timeoutMs) {
    const found = document.querySelector(selector);
    if (found && isElementVisible(found)) return found;
    await sleep(200);
  }
  return null;
}

/**
 * 후보 중 첫 매칭(가시 요소 우선). 타임아웃 시 null.
 */
export async function waitForAnySelector(
  selectors: readonly string[],
  timeoutMs = 5000
): Promise<{ element: Element; selector: string } | null> {
  const startedAt = Date.now();
  while (Date.now() - startedAt < timeoutMs) {
    for (const selector of selectors) {
      const found = document.querySelector(selector);
      if (found && isElementVisible(found)) {
        return { element: found, selector };
      }
    }
    await sleep(200);
  }
  return null;
}

export function isElementDisabled(element: Element): boolean {
  if (!(element instanceof HTMLElement)) return true;
  const disabledAttr = element.getAttribute("disabled");
  const ariaDisabled = element.getAttribute("aria-disabled");
  return disabledAttr !== null || ariaDisabled === "true" || element.matches(":disabled");
}

export async function clickElement(
  element: Element
): Promise<{ ok: true } | { ok: false; error: string; errorCode: string }> {
  if (!(element instanceof HTMLElement)) {
    return {
      ok: false,
      error: "Element is not clickable",
      errorCode: "INVALID_ELEMENT",
    };
  }

  if (isElementDisabled(element)) {
    return {
      ok: false,
      error: "Element is disabled",
      errorCode: "ELEMENT_DISABLED",
    };
  }

  try {
    safeClick(element);
    return { ok: true };
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    return {
      ok: false,
      error: msg || "Click failed",
      errorCode: msg.toLowerCase().includes("disabled") ? "ELEMENT_DISABLED" : "INVALID_ELEMENT",
    };
  }
}

export async function clickFirstAvailableSelector(
  selectors: readonly string[],
  timeoutMs = 5000
): Promise<
  { ok: true; selector: string } | { ok: false; error: string; errorCode: string }
> {
  const found = await waitForAnySelector(selectors, timeoutMs);

  if (!found) {
    return {
      ok: false,
      error: "Selector not found in candidates",
      errorCode: "SELECTOR_NOT_FOUND",
    };
  }

  const clicked = await clickElement(found.element);

  if (!clicked.ok) {
    return clicked;
  }

  return {
    ok: true,
    selector: found.selector,
  };
}

export async function clickSelector(
  selector: string,
  timeoutMs = 5000
): Promise<{ ok: true } | { ok: false; error: string; errorCode: string }> {
  const element = await waitForSelectorSafe(selector, timeoutMs);

  if (!element) {
    return {
      ok: false,
      error: `Selector not found: ${selector}`,
      errorCode: "SELECTOR_NOT_FOUND",
    };
  }

  return clickElement(element);
}

export function refreshPage(): void {
  window.location.reload();
}

export function queryTextExists(keyword: string): boolean {
  return document.body?.innerText?.includes(keyword) ?? false;
}

export function getBodyTextSnapshot(limit = 500): string {
  return (document.body?.innerText || "").replace(/\s+/g, " ").trim().slice(0, limit);
}

/** 본문에 키워드 중 하나라도 나타나는지 폴링 */
export async function waitForTextAny(
  keywords: readonly string[],
  timeoutMs = 3000
): Promise<{ ok: true; keyword: string } | { ok: false }> {
  const startedAt = Date.now();
  while (Date.now() - startedAt < timeoutMs) {
    const bodyText = document.body?.innerText || "";
    const matched = keywords.find((keyword) => bodyText.includes(keyword));
    if (matched) {
      return { ok: true, keyword: matched };
    }
    await sleep(200);
  }
  return { ok: false };
}

/** `reload()` 이후 `complete` 근처까지 대기(보조) */
export async function waitForPageReloadSettled(timeoutMs = 5000): Promise<{ ok: true } | { ok: false }> {
  const startedAt = Date.now();
  while (Date.now() - startedAt < timeoutMs) {
    if (document.readyState === "complete") {
      await sleep(300);
      return { ok: true };
    }
    await sleep(200);
  }
  return { ok: false };
}

/**
 * flowExecutor 기반 단계에서 사용 — 타임아웃 시 throw.
 */
export async function waitForSelectorStrict(
  doc: Document,
  selector: string,
  timeoutMs: number
): Promise<Element> {
  return waitForSelector(doc, selector, timeoutMs);
}
