/**
 * DOM 헬퍼 — 탭 문서(context)에서만 호출해야 합니다(background SW 에서 document 없음).
 */

export function sleep(ms: number): Promise<void> {
  return new Promise((r) => setTimeout(r, ms));
}

function describeEl(el: Element | null): string {
  if (!el) return "(null)";
  const id = el.id ? `#${el.id}` : "";
  const tag = el.tagName.toLowerCase();
  const cls = el.classList?.length ? `.${Array.from(el.classList).slice(0, 2).join(".")}` : "";
  return `${tag}${id}${cls}`;
}

export function isElementVisible(element: Element): boolean {
  if (!(element instanceof HTMLElement)) {
    return false;
  }
  const style = window.getComputedStyle(element);
  if (style.display === "none" || style.visibility === "hidden" || Number(style.opacity) === 0) {
    return false;
  }
  const rect = element.getBoundingClientRect();
  return rect.width > 0 && rect.height > 0;
}

export async function waitForAnySelector(
  root: Document | Element,
  selectors: string[],
  timeoutMs: number,
  pollMs = 100
): Promise<{ element: Element; selector: string }> {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    for (const selector of selectors) {
      const el = root.querySelector(selector);
      if (el && isElementVisible(el)) {
        return { element: el, selector };
      }
    }
    await sleep(pollMs);
  }
  throw new Error(`waitForAnySelector timeout (${timeoutMs}ms): [${selectors.join(", ")}]`);
}

export async function waitForText(
  doc: Document,
  text: string,
  timeoutMs: number,
  pollMs = 200
): Promise<void> {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    const bodyText = doc.body?.innerText ?? "";
    if (bodyText.includes(text)) return;
    await sleep(pollMs);
  }
  throw new Error(`waitForText timeout (${timeoutMs}ms): "${text}"`);
}

/** 본문에 후보 문자열 중 하나라도 나타날 때까지 대기. 매칭된 원문 키워드 반환. */
export async function waitForAnyText(
  doc: Document,
  texts: readonly string[],
  timeoutMs: number,
  pollMs = 200
): Promise<{ matched: string }> {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    const body = (doc.body?.innerText ?? "").toLowerCase();
    for (const text of texts) {
      if (body.includes(text.toLowerCase())) {
        return { matched: text };
      }
    }
    await sleep(pollMs);
  }
  throw new Error(`waitForAnyText timeout (${timeoutMs}ms)`);
}

export async function waitForSelector(
  root: Document | Element,
  selector: string,
  timeoutMs: number,
  pollMs = 100
): Promise<Element> {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    const el = root.querySelector(selector);
    if (el) return el;
    await sleep(pollMs);
  }
  throw new Error(`waitForSelector timeout (${timeoutMs}ms): "${selector}"`);
}

export function safeClick(element: Element): void {
  if (!(element instanceof HTMLElement)) {
    throw new Error(`click failed: not HTMLElement (${describeEl(element)})`);
  }
  try {
    if (element.matches(":disabled")) {
      throw new Error(`click failed: element disabled (${describeEl(element)})`);
    }
  } catch {
    // :disabled on unsupported nodes — ignore
  }
  element.click();
}

export function typeInput(element: Element, value: string): void {
  if (!(element instanceof HTMLInputElement) && !(element instanceof HTMLTextAreaElement)) {
    throw new Error(`type failed: expected input/textarea, got ${describeEl(element)}`);
  }
  element.focus();
  element.value = "";
  element.dispatchEvent(new Event("input", { bubbles: true }));
  element.value = value;
  element.dispatchEvent(new Event("input", { bubbles: true }));
  element.dispatchEvent(new Event("change", { bubbles: true }));
}
