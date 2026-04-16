import { getRuntimeApiBaseUrl } from "@/shared/config/runtime";

function trimTrailingSlash(value: string) {
  return value.replace(/\/+$/, "");
}

function ensureLeadingSlash(value: string) {
  return value.startsWith("/") ? value : `/${value}`;
}

export function buildApiUrl(path: string) {
  return `${trimTrailingSlash(getRuntimeApiBaseUrl())}${ensureLeadingSlash(path)}`;
}
