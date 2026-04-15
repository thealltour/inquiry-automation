import { randomBytes } from "node:crypto";

/**
 * job 단위 추적용 ID (`jobId` + 시간 + 랜덤 suffix).
 */
export function createTraceId(jobId: string): string {
  const safe = jobId.replace(/[^a-zA-Z0-9_-]+/g, "_").slice(0, 64);
  const suffix = randomBytes(4).toString("hex");
  return `job_${safe}_${Date.now()}_${suffix}`;
}
