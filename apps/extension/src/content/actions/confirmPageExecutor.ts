import type { DetectedPageContext, PageExecutor } from "./actionExecutorTypes.js";
import { buildActionFailure, buildActionStopped, buildActionSuccess } from "./actionResultBuilder.js";
import { executeFinalizePaymentFlow } from "../completionFlow/executeCompletionFlow.js";
import {
  clickElement,
  getBodyTextSnapshot,
  waitForAnySelector,
} from "./domActionUtils.js";
import {
  extractRowSummaries,
  getMatchedElements,
  getSelectorMatchSummary,
} from "./domSearchUtils.js";
import { confirmPageSelectors } from "./confirmPageSelectors.js";
import { findBestRowMatch, ROW_MATCH_MIN_SCORE } from "./rowMatchUtils.js";
import { logActionExecution } from "./actionExecutionLogger.js";
import { ProviderActionTypes } from "./contractTypes.js";

function contextMeta(pageContext: DetectedPageContext): Record<string, unknown> {
  return {
    detectorConfidence: pageContext.confidence,
    detectorReasons: pageContext.reasons?.slice(0, 12),
    pageState: pageContext.pageState,
  };
}

function isBlockedByPageState(pageContext: DetectedPageContext): boolean {
  return (
    pageContext.pageState === "LOGIN_REQUIRED" ||
    pageContext.pageState === "SESSION_EXPIRED" ||
    Boolean(pageContext.sessionExpired)
  );
}

function findOpenControlInRow(row: Element): Element {
  for (const sel of confirmPageSelectors.openButtonCandidates) {
    const el = row.querySelector(sel);
    if (el) return el;
  }
  return row;
}

export const confirmPageExecutor: PageExecutor = async ({ command, pageContext }) => {
  logActionExecution({
    step: "CONFIRM_EXECUTOR_START",
    action: command.action,
    pageRole: pageContext.pageRole,
  });

  if (isBlockedByPageState(pageContext)) {
    return buildActionStopped({
      message: "Session expired or login required on confirm page",
      data: {
        ...contextMeta(pageContext),
        snapshot: getBodyTextSnapshot(),
      },
    });
  }

  switch (command.action) {
    case ProviderActionTypes.CONFIRM_SCAN_PENDING: {
      const rows = getMatchedElements(confirmPageSelectors.listRows);
      const summaries = extractRowSummaries(rows);
      const selectorSummary = getSelectorMatchSummary([
        ...confirmPageSelectors.pageStrongMarkers,
        ...confirmPageSelectors.pageReadySelectors.slice(0, 4),
      ]);

      return buildActionSuccess({
        message: "CONFIRM_SCAN_PENDING completed",
        data: {
          count: rows.length,
          hasPending: rows.length > 0,
          items: summaries,
          selectorSummary,
          ...contextMeta(pageContext),
        },
      });
    }

    case ProviderActionTypes.CONFIRM_OPEN_TARGET: {
      if (!command.targetId) {
        return buildActionFailure({
          message: "targetId is required",
          errorCode: "MISSING_REQUIRED_FIELD",
        });
      }

      const rows = getMatchedElements(confirmPageSelectors.listRows);
      const match = findBestRowMatch({
        rows,
        targetId: command.targetId,
        targetSelectors: confirmPageSelectors.targetTextCandidates,
      });

      if (!match.found) {
        return buildActionFailure({
          message: `Target not found: ${command.targetId}`,
          errorCode: "TARGET_NOT_FOUND",
          data: {
            candidateRows: match.candidates,
            selectorSummary: getSelectorMatchSummary([...confirmPageSelectors.listRows]),
            ...contextMeta(pageContext),
          },
        });
      }

      if (match.bestMatch.score < ROW_MATCH_MIN_SCORE) {
        return buildActionFailure({
          message: `Weak row match for targetId (score=${match.bestMatch.score})`,
          errorCode: "ROW_MATCH_WEAK",
          data: {
            bestMatch: match.bestMatch,
            candidateRows: match.candidates,
            ...contextMeta(pageContext),
          },
        });
      }

      const openTarget = findOpenControlInRow(match.row);
      const clickResult = await clickElement(openTarget);

      if (!clickResult.ok) {
        return buildActionFailure({
          message: clickResult.error,
          errorCode: clickResult.errorCode,
          data: { ...contextMeta(pageContext), bestMatch: match.bestMatch },
        });
      }

      const detailHit = await waitForAnySelector(
        [...confirmPageSelectors.detailAreaSelectors],
        2500
      );

      return buildActionSuccess({
        message: "CONFIRM_OPEN_TARGET completed",
        data: {
          targetId: command.targetId,
          bestMatch: match.bestMatch,
          candidateRows: match.candidates.slice(0, 5),
          detailAreaMatched: Boolean(detailHit),
          ...contextMeta(pageContext),
        },
      });
    }

    case ProviderActionTypes.CONFIRM_FINALIZE_PAYMENT: {
      const flowResult = await executeFinalizePaymentFlow();
      if (!flowResult.success) {
        return buildActionFailure({
          message: flowResult.message,
          errorCode: flowResult.errorCode,
          data: {
            ...flowResult.data,
            selectorSummary: getSelectorMatchSummary([
              ...confirmPageSelectors.finalizeButtonCandidates.slice(0, 6),
            ]),
            ...contextMeta(pageContext),
          },
        });
      }
      return buildActionSuccess({
        message: flowResult.message,
        data: {
          ...flowResult.data,
          selectorSummary: getSelectorMatchSummary([
            ...confirmPageSelectors.finalizeButtonCandidates.slice(0, 6),
          ]),
          ...contextMeta(pageContext),
        },
      });
    }

    default:
      return buildActionFailure({
        message: `Unsupported confirm page action: ${command.action}`,
        errorCode: "UNSUPPORTED_ACTION",
      });
  }
};
