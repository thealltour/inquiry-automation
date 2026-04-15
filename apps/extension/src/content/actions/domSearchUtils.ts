/** innerHTML dump 금지 — 텍스트 정규화·요약만 사용 */

export function normalizeText(value: string | null | undefined): string {
  return (value || "").replace(/\s+/g, " ").trim();
}

export function safeIncludes(value: string | null | undefined, keyword: string): boolean {
  return !!value && value.toLowerCase().includes(keyword.toLowerCase());
}

export function getFirstMatchedElement(
  selectors: readonly string[],
  root: ParentNode = document
): Element | null {
  for (const selector of selectors) {
    const found = root.querySelector(selector);
    if (found) return found;
  }
  return null;
}

/**
 * 후보 selector 중 **첫 번째로 1개 이상 매칭되는** selector의 결과만 반환.
 */
export function getMatchedElements(
  selectors: readonly string[],
  root: ParentNode = document
): Element[] {
  for (const selector of selectors) {
    const found = Array.from(root.querySelectorAll(selector));
    if (found.length > 0) return found;
  }
  return [];
}

export function elementTextIncludes(element: Element, keyword: string): boolean {
  const text = normalizeText(element.textContent);
  return text.includes(keyword);
}

export function pageHasAnyKeyword(keywords: readonly string[]): boolean {
  const text = normalizeText(document.body?.innerText).toLowerCase();
  return keywords.some((keyword) => text.includes(keyword.toLowerCase()));
}

export function countMatchedKeywords(keywords: readonly string[]): number {
  const text = normalizeText(document.body?.innerText).toLowerCase();
  return keywords.filter((keyword) => text.includes(keyword.toLowerCase())).length;
}

export function countMatchedSelectors(selectors: readonly string[]): number {
  let count = 0;
  for (const selector of selectors) {
    try {
      if (document.querySelector(selector)) count += 1;
    } catch {
      /* invalid selector */
    }
  }
  return count;
}

export function getMatchedSelectors(selectors: readonly string[]): string[] {
  const out: string[] = [];
  for (const selector of selectors) {
    try {
      if (document.querySelector(selector)) out.push(selector);
    } catch {
      /* skip */
    }
  }
  return out;
}

export function findRowByTargetId(params: { rows: Element[]; targetId: string }): Element | null {
  const normalizedTargetId = normalizeText(params.targetId);
  if (!normalizedTargetId) return null;

  for (const row of params.rows) {
    const rowText = normalizeText(row.textContent);
    if (rowText.includes(normalizedTargetId)) {
      return row;
    }
  }

  return null;
}

export function extractRowSummaries(rows: Element[], maxRows = 20): { index: number; text: string }[] {
  return rows.slice(0, maxRows).map((row, index) => ({
    index,
    text: normalizeText(row.textContent).slice(0, 200),
  }));
}

export function getSelectorMatchSummary(selectors: readonly string[]): { selector: string; matched: boolean }[] {
  return selectors.map((selector) => {
    try {
      return { selector, matched: !!document.querySelector(selector) };
    } catch {
      return { selector, matched: false };
    }
  });
}
