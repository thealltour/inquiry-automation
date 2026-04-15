import type { ProviderExecutionCommand, ProviderExecutionResult } from "./contractTypes.js";
import { ProviderActionTypes, ProviderPageRoles } from "./contractTypes.js";
import type { DetectedPageContext } from "./actionExecutorTypes.js";
import { logActionExecution } from "./actionExecutionLogger.js";
import { getBodyTextSnapshot } from "./domActionUtils.js";
import { getSelectorMatchSummary } from "./domSearchUtils.js";
import { detectPageContext } from "./pageContextDetector.js";
import { requestPageExecutor } from "./requestPageExecutor.js";
import { confirmPageExecutor } from "./confirmPageExecutor.js";
import { keepalivePageExecutor } from "./keepalivePageExecutor.js";

function buildPageContextData(pageContext: DetectedPageContext): Record<string, unknown> {
  return {
    detectedPageRole: pageContext.pageRole,
    pageState: pageContext.pageState,
    confidence: pageContext.confidence,
    reasons: pageContext.reasons,
    readyState: pageContext.readyState,
    sessionExpired: pageContext.sessionExpired,
    loginRequired: pageContext.loginRequired,
    url: pageContext.url,
    title: pageContext.title,
    snapshot: getBodyTextSnapshot(400),
  };
}

function diagnosticExtras(pageContext: DetectedPageContext): Record<string, unknown> {
  return {
    selectorProbe: getSelectorMatchSummary(["main", "body", "[role='main']", ".content"]),
  };
}

function normalizeSummaryConfidence(c: number | undefined): number | undefined {
  if (c === undefined || Number.isNaN(c)) return undefined;
  return Math.round(Math.max(0, Math.min(1, c)) * 100) / 100;
}

function enrichSuccessWithPageContextSummary(
  pageContext: DetectedPageContext,
  result: ProviderExecutionResult
): ProviderExecutionResult {
  if (!result.success) return result;
  const existing =
    result.data !== undefined &&
    result.data !== null &&
    typeof result.data === "object" &&
    !Array.isArray(result.data)
      ? (result.data as Record<string, unknown>)
      : {};
  return {
    ...result,
    data: {
      ...existing,
      pageContextSummary: {
        detectedPageRole: pageContext.pageRole,
        pageState: pageContext.pageState,
        confidence: normalizeSummaryConfidence(pageContext.confidence),
        reasons: Array.isArray(pageContext.reasons) ? pageContext.reasons.slice(0, 8) : pageContext.reasons,
        readyState: pageContext.readyState,
      },
    },
  };
}

export async function executeProviderCommand(
  command: ProviderExecutionCommand
): Promise<ProviderExecutionResult> {
  const pageContext = detectPageContext();

  logActionExecution({
    step: "COMMAND_RECEIVED",
    action: command.action,
    pageRole: command.pageRole,
    data: buildPageContextData(pageContext),
  });

  if (command.action === ProviderActionTypes.HEALTHCHECK) {
    return enrichSuccessWithPageContextSummary(pageContext, await keepalivePageExecutor({ command, pageContext }));
  }

  if (
    pageContext.pageState === "LOGIN_REQUIRED" ||
    pageContext.pageState === "SESSION_EXPIRED"
  ) {
    return {
      success: false,
      shouldStop: true,
      message:
        pageContext.pageState === "SESSION_EXPIRED"
          ? "Session expired or re-login required"
          : "Login required",
      errorCode: "RUNTIME_STOPPED",
      data: { ...buildPageContextData(pageContext), ...diagnosticExtras(pageContext) },
    };
  }

  if (pageContext.pageState === "LOADING") {
    return {
      success: false,
      message: "Page is still loading",
      errorCode: "TAB_NOT_READY",
      data: { ...buildPageContextData(pageContext), ...diagnosticExtras(pageContext) },
    };
  }

  if (pageContext.pageState === "UNKNOWN") {
    return {
      success: false,
      message: "Page context could not be classified with sufficient confidence",
      errorCode: "PAGE_CONTEXT_MISMATCH",
      data: { ...buildPageContextData(pageContext), ...diagnosticExtras(pageContext) },
    };
  }

  if (pageContext.pageRole !== command.pageRole) {
    return {
      success: false,
      message: `Page role mismatch: expected ${command.pageRole}, got ${pageContext.pageRole}`,
      errorCode: "PAGE_CONTEXT_MISMATCH",
      data: {
        ...buildPageContextData(pageContext),
        ...diagnosticExtras(pageContext),
        expectedPageRole: command.pageRole,
      },
    };
  }

  switch (command.pageRole) {
    case ProviderPageRoles.REQUEST_PAGE:
      return enrichSuccessWithPageContextSummary(pageContext, await requestPageExecutor({ command, pageContext }));
    case ProviderPageRoles.CONFIRM_PAGE:
      return enrichSuccessWithPageContextSummary(pageContext, await confirmPageExecutor({ command, pageContext }));
    case ProviderPageRoles.KEEPALIVE_PAGE:
      return enrichSuccessWithPageContextSummary(pageContext, await keepalivePageExecutor({ command, pageContext }));
    default:
      return {
        success: false,
        message: `Unsupported pageRole: ${command.pageRole}`,
        errorCode: "INVALID_PAGE_ROLE",
        data: { ...buildPageContextData(pageContext), ...diagnosticExtras(pageContext) },
      };
  }
}
