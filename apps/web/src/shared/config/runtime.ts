import { getDefaultApiBaseURL, normalizeBaseURL } from "@/shared/config/env";
import { logger } from "@/shared/lib/logger";

export function resolveApiBaseURL(storedBaseURL?: string) {
  const normalizedStoredBaseURL = normalizeBaseURL(storedBaseURL ?? "");
  return normalizedStoredBaseURL || getDefaultApiBaseURL();
}

export function getStoredApiBaseUrlFromStorage() {
  if (typeof window === "undefined") {
    return "";
  }

  try {
    const rawValue = window.localStorage.getItem("web.settings");

    if (!rawValue) {
      return "";
    }

    const parsedValue = JSON.parse(rawValue) as {
      state?: {
        apiBaseURL?: string;
      };
    };

    return normalizeBaseURL(parsedValue.state?.apiBaseURL ?? "");
  } catch {
    return "";
  }
}

export function getRuntimeApiBaseUrl() {
  if (typeof window === "undefined") {
    return getDefaultApiBaseURL();
  }

  const storedBaseURL = getStoredApiBaseUrlFromStorage();
  const resolvedBaseURL = resolveApiBaseURL(storedBaseURL);

  logger.debug("Resolved runtime api base url", {
    hasStoredBaseURL: Boolean(storedBaseURL),
    resolvedBaseURL,
  });

  return resolvedBaseURL;
}
