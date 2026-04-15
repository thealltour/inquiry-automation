import type { SupabaseClient } from "@supabase/supabase-js";
import type { ExecutionRow } from "../types/jobTypes";

const PENDING_BATCH_LIMIT = 50;

function isEligibleForRun(row: ExecutionRow, nowMs: number): boolean {
  if (row.next_retry_at == null || String(row.next_retry_at).trim() === "") {
    return true;
  }
  const t = new Date(row.next_retry_at).getTime();
  if (!Number.isFinite(t)) return true;
  return t <= nowMs;
}

/**
 * 실행 가능한 execution 1건 조회 — `PENDING`, `created_at` 오름차순,
 * `next_retry_at` 이 없거나 현재 시각 이하인 것만.
 *
 * PostgREST `or` + ISO 타임스탬프 이스케이프 이슈를 피하기 위해 소량 배치 후 메모리에서 필터합니다.
 * `runWorkerOnce` 시작 시 `recoverStaleExecutions` 로 stale `RUNNING` → `PENDING` 복구 후 호출됨.
 * 실패 시 retry 여부는 `processExecution` + `executionErrorPolicyService`(PR-WORKER-13) 에서 판별.
 */
export async function getNextPendingExecution(
  supabase: SupabaseClient
): Promise<ExecutionRow | null> {
  const nowMs = Date.now();

  const { data: rows, error } = await supabase
    .from("executions")
    .select("*")
    .eq("status", "PENDING")
    .order("created_at", { ascending: true })
    .limit(PENDING_BATCH_LIMIT);

  if (error) throw error;

  const list = (rows ?? []) as ExecutionRow[];
  const eligible = list.find((e) => isEligibleForRun(e, nowMs));
  return eligible ?? null;
}
