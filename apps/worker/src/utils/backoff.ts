/** exponential backoff 기본 간격(ms) — 5s, 10s, 20s, … */
export const DEFAULT_BACKOFF_BASE_MS = 5000;

/** backoff 상한(ms) — 5분 */
export const DEFAULT_BACKOFF_MAX_MS = 300_000;

/**
 * `attempt` 는 1-base (첫 재시도 대기면 attempt=1 → baseDelay).
 * 이후 jitter 는 이 util 밖에서 붙이면 됨.
 */
export function computeBackoffMs({
  attempt,
  baseDelayMs = DEFAULT_BACKOFF_BASE_MS,
  maxDelayMs = DEFAULT_BACKOFF_MAX_MS,
}: {
  attempt: number;
  baseDelayMs?: number;
  maxDelayMs?: number;
}): number {
  const raw = baseDelayMs * Math.pow(2, Math.max(0, attempt - 1));
  return Math.min(raw, maxDelayMs);
}
