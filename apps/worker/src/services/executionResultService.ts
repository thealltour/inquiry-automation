import type { SupabaseClient } from "@supabase/supabase-js";

export type ExecutionFinalStatus = "SUCCESS" | "FAILED" | "STOPPED";

/**
 * 최종 종료(SUCCESS / FAILED / STOPPED)만 반영. 재시도 스케줄은 `executionRetryService` 사용.
 */
export async function updateExecutionResult(
  supabase: SupabaseClient,
  {
    executionId,
    status,
    result,
    error,
    /** true 이면 `next_retry_at` 만 null 로 정리(성공·최종 실패·중단 시 스케줄 잔여 제거) */
    clearNextRetryAt,
  }: {
    executionId: string;
    status: ExecutionFinalStatus;
    result?: unknown;
    error?: string;
    clearNextRetryAt?: boolean;
  }
): Promise<void> {
  const payload: Record<string, unknown> = {
    status,
    finished_at: new Date().toISOString(),
    heartbeat_at: null,
  };
  if (result !== undefined) payload.result = result;
  if (error !== undefined) payload.error = error;
  if (clearNextRetryAt) payload.next_retry_at = null;

  const { error: dbError } = await supabase.from("executions").update(payload).eq("id", executionId);

  if (dbError) throw dbError;
}
