import type { DetectedPageContext, PageExecutor } from "./actionExecutorTypes.js";
import { logActionExecution } from "./actionExecutionLogger.js";
import { ProviderActionTypes } from "./contractTypes.js";
import { getBodyTextSnapshot, refreshPage } from "./domActionUtils.js";
import { getSelectorMatchSummary } from "./domSearchUtils.js";
import { keepalivePageSelectors } from "./keepalivePageSelectors.js";

function buildContextData(pageContext: DetectedPageContext): Record<string, unknown> {
  return {
    detectedPageRole: pageContext.pageRole,
    pageState: pageContext.pageState,
    confidence: pageContext.confidence,
    reasons: pageContext.reasons,
    url: pageContext.url,
    title: pageContext.title,
    readyState: pageContext.readyState,
    sessionExpired: pageContext.sessionExpired,
    loginRequired: pageContext.loginRequired,
  };
}

function keepaliveSelectorSummary() {
  return getSelectorMatchSummary([
    ...keepalivePageSelectors.pageStrongMarkers,
    ...keepalivePageSelectors.pageReadySelectors.slice(0, 5),
  ]);
}

export const keepalivePageExecutor: PageExecutor = async ({ command, pageContext }) => {
  logActionExecution({
    step: "KEEPALIVE_EXECUTOR_START",
    action: command.action,
    pageRole: pageContext.pageRole,
  });

  const contextData = buildContextData(pageContext);

  const sessionBlocked =
    pageContext.pageState === "LOGIN_REQUIRED" ||
    pageContext.pageState === "SESSION_EXPIRED" ||
    Boolean(pageContext.sessionExpired);

  if (
    sessionBlocked &&
    command.action !== ProviderActionTypes.HEALTHCHECK &&
    command.action !== ProviderActionTypes.SESSION_KEEPALIVE
  ) {
    return {
      success: false,
      shouldStop: true,
      message: "Session expired or login required on keepalive page",
      errorCode: "RUNTIME_STOPPED",
      data: {
        ...contextData,
        snapshot: getBodyTextSnapshot(300),
        selectorSummary: keepaliveSelectorSummary(),
      },
    };
  }

  switch (command.action) {
    case ProviderActionTypes.SESSION_REFRESH: {
      if (
        pageContext.pageState === "LOGIN_REQUIRED" ||
        pageContext.pageState === "SESSION_EXPIRED"
      ) {
        return {
          success: false,
          shouldStop: true,
          message: "Cannot refresh because login or session recovery is required",
          errorCode: "RUNTIME_STOPPED",
          data: {
            ...contextData,
            snapshot: getBodyTextSnapshot(300),
          },
        };
      }

      const beforeRefreshContext = { ...contextData };
      refreshPage();
      return {
        success: true,
        message: "SESSION_REFRESH triggered",
        data: {
          ...contextData,
          refreshed: true,
          beforeRefreshContext,
          refreshedAt: new Date().toISOString(),
        },
      };
    }

    case ProviderActionTypes.SESSION_KEEPALIVE: {
      return {
        success: true,
        message: "SESSION_KEEPALIVE completed",
        data: {
          ...contextData,
          selectorSummary: keepaliveSelectorSummary(),
        },
      };
    }

    case ProviderActionTypes.HEALTHCHECK: {
      return {
        success: true,
        message: "HEALTHCHECK completed",
        data: {
          ...contextData,
          snapshot: getBodyTextSnapshot(300),
          selectorSummary: keepaliveSelectorSummary(),
        },
      };
    }

    default:
      return {
        success: false,
        message: `Unsupported keepalive action: ${command.action}`,
        errorCode: "UNSUPPORTED_ACTION",
        data: { ...contextData, selectorSummary: keepaliveSelectorSummary() },
      };
  }
};
