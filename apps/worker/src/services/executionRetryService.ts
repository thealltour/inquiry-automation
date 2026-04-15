import type { SupabaseClient } from "@supabase/supabase-js";

import { workerConfig } from "../config/workerConfig";
import { computeBackoffMs } from "../utils/backoff";

export function shouldRetryExecution(params: {
  retryCount?: number | null;
  maxRetryCount?: number | null;
}): boolean {
  const retryCount = params.retryCount ?? 0;
  const maxRetryCount = params.maxRetryCount ?? workerConfig.maxRetryCount;
  return retryCount < maxRetryCount;
}

export function getNextRetryAt(params: {
  retryCount?: number | null;
  baseDelayMs?: number;
  maxDelayMs?: number;
}): string {
  const retryCount = params.retryCount ?? 0;
  const delay = computeBackoffMs({
    attempt: retryCount + 1,
    baseDelayMs: params.baseDelayMs ?? workerConfig.retryBaseDelayMs,
    maxDelayMs: params.maxDelayMs ?? workerConfig.retryMaxDelayMs,
  });

  return new Date(Date.now() + delay).toISOString();
}

export async function scheduleExecutionRetry(
  supabase: SupabaseClient,
  params: {
    executionId: string;
    retryCount: number;
    error?: string;
    nextRetryAt: string;
  }
): Promise<void> {
  const { executionId, retryCount, error, nextRetryAt } = params;

  const { error: dbError } = await supabase
    .from("executions")
    .update({
      status: "PENDING",
      retry_count: retryCount,
      error: error ?? null,
      next_retry_at: nextRetryAt,
      started_at: null,
      finished_at: null,
      heartbeat_at: null,
    })
    .eq("id", executionId);

  if (dbError) throw dbError;
}
