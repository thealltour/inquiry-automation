/**
 * execution 시도(`execution_attempts`) 기록.
 * TODO(PR 이후): 시도 단위 생존 신호가 필요하면 `heartbeat_at` / `last_log_at` 등 컬럼·갱신 로직 추가.
 * 현재는 `executions.heartbeat_at` 만 운영 소스로 사용 (PR-WORKER-14).
 */
import type { SupabaseClient } from "@supabase/supabase-js";
import type { ExecutionAttemptRow } from "../types/jobTypes";

export async function getNextAttemptNo(
  supabase: SupabaseClient,
  executionId: string
): Promise<number> {
  const { data, error } = await supabase
    .from("execution_attempts")
    .select("attempt_no")
    .eq("execution_id", executionId)
    .order("attempt_no", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) throw error;

  const prev = (data as { attempt_no?: number } | null)?.attempt_no ?? 0;
  return prev + 1;
}

export async function createExecutionAttempt(
  supabase: SupabaseClient,
  params: {
    executionId: string;
    workerName?: string | null;
    triggerReason?: string | null;
  }
): Promise<ExecutionAttemptRow> {
  const attemptNo = await getNextAttemptNo(supabase, params.executionId);

  const payload = {
    execution_id: params.executionId,
    attempt_no: attemptNo,
    status: "RUNNING" as const,
    started_at: new Date().toISOString(),
    worker_name: params.workerName ?? null,
    trigger_reason: params.triggerReason ?? null,
  };

  const { data, error } = await supabase
    .from("execution_attempts")
    .insert(payload)
    .select("*")
    .single();

  if (error) throw error;
  return data as ExecutionAttemptRow;
}

export type CompleteAttemptStatus = "SUCCESS" | "FAILED" | "STOPPED";

export async function completeExecutionAttempt(
  supabase: SupabaseClient,
  params: {
    attemptId: string;
    status: CompleteAttemptStatus;
    error?: string;
    result?: unknown;
  }
): Promise<void> {
  const payload: Record<string, unknown> = {
    status: params.status,
    finished_at: new Date().toISOString(),
  };
  if (params.error !== undefined) payload.error = params.error;
  if (params.result !== undefined) payload.result = params.result;

  const { error } = await supabase.from("execution_attempts").update(payload).eq("id", params.attemptId);

  if (error) throw error;
}

/** attempt 행 생성 실패 시 claim 만 되돌림 (RUNNING → PENDING, started_at 제거) */
export async function releaseExecutionClaimToPending(
  supabase: SupabaseClient,
  executionId: string
): Promise<void> {
  const { error } = await supabase
    .from("executions")
    .update({ status: "PENDING", started_at: null, heartbeat_at: null })
    .eq("id", executionId)
    .eq("status", "RUNNING");

  if (error) throw error;
}
