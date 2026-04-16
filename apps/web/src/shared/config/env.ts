const trimTrailingSlash = (value: string) => value.replace(/\/+$/, "");

export function normalizeBaseURL(value: string) {
  return trimTrailingSlash(value.trim());
}

export function getDefaultApiBaseURL() {
  const fallback = process.env.NEXT_PUBLIC_DEFAULT_API_BASE_URL ?? "http://localhost:3001";
  return normalizeBaseURL(fallback);
}
