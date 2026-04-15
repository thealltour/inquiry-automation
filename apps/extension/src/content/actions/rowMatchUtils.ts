/** 이 점수 미만이면 `ROW_MATCH_WEAK` 처리 권장 */
export const ROW_MATCH_MIN_SCORE = 10;

function normalizeText(value: string | null | undefined): string {
  return (value || "")
    .replace(/\s+/g, " ")
    .replace(/[\-_/]/g, "")
    .trim()
    .toLowerCase();
}

function normalizeCompact(value: string | null | undefined): string {
  return (value || "")
    .replace(/\s+/g, "")
    .replace(/[\-_/]/g, "")
    .trim()
    .toLowerCase();
}

export function extractRowText(row: Element): string {
  return (row.textContent || "").replace(/\s+/g, " ").trim();
}

export function scoreRowMatch(params: {
  row: Element;
  targetId: string;
  targetSelectors?: readonly string[];
}): { score: number; reasons: string[]; rowText: string } {
  const { row, targetId } = params;
  const rowText = extractRowText(row);
  const normalizedRowText = normalizeText(rowText);
  const compactRowText = normalizeCompact(rowText);
  const normalizedTarget = normalizeText(targetId);
  const compactTarget = normalizeCompact(targetId);

  let score = 0;
  const reasons: string[] = [];

  if (normalizedTarget && normalizedRowText.includes(normalizedTarget)) {
    score += 10;
    reasons.push("row-text-includes");
  }

  if (compactTarget && compactRowText.includes(compactTarget)) {
    score += 15;
    reasons.push("row-compact-includes");
  }

  const selectors = params.targetSelectors ?? [];
  for (const selector of selectors) {
    let found: Element | null = null;
    try {
      found = row.querySelector(selector);
    } catch {
      continue;
    }
    if (!found) continue;

    const foundText = extractRowText(found);
    if (!foundText) continue;

    const normalizedFoundText = normalizeText(foundText);
    const compactFoundText = normalizeCompact(foundText);

    if (normalizedTarget && normalizedFoundText === normalizedTarget) {
      score += 30;
      reasons.push(`target-selector-exact:${selector}`);
    } else if (compactTarget && compactFoundText === compactTarget) {
      score += 35;
      reasons.push(`target-selector-compact-exact:${selector}`);
    } else if (normalizedTarget && normalizedFoundText.includes(normalizedTarget)) {
      score += 20;
      reasons.push(`target-selector-includes:${selector}`);
    }
  }

  return {
    score,
    reasons,
    rowText: rowText.slice(0, 300),
  };
}

export type RowMatchCandidate = {
  index: number;
  score: number;
  reasons: string[];
  rowText: string;
};

export function findBestRowMatch(params: {
  rows: Element[];
  targetId: string;
  targetSelectors?: readonly string[];
}):
  | {
      found: true;
      row: Element;
      bestMatch: RowMatchCandidate;
      candidates: RowMatchCandidate[];
    }
  | {
      found: false;
      candidates: RowMatchCandidate[];
    } {
  const scored = params.rows.map((row, index) => {
    const result = scoreRowMatch({
      row,
      targetId: params.targetId,
      targetSelectors: params.targetSelectors,
    });
    return {
      index,
      row,
      score: result.score,
      reasons: result.reasons,
      rowText: result.rowText,
    };
  });

  scored.sort((a, b) => b.score - a.score);

  const best = scored[0];

  if (!best || best.score <= 0) {
    return {
      found: false,
      candidates: scored.slice(0, 10).map(({ index, score, reasons, rowText }) => ({
        index,
        score,
        reasons,
        rowText,
      })),
    };
  }

  const candidates: RowMatchCandidate[] = scored.slice(0, 10).map(({ index, score, reasons, rowText }) => ({
    index,
    score,
    reasons,
    rowText,
  }));

  return {
    found: true,
    row: best.row,
    bestMatch: {
      index: best.index,
      score: best.score,
      reasons: best.reasons,
      rowText: best.rowText,
    },
    candidates,
  };
}
