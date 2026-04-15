import type { SupabaseClient } from "@supabase/supabase-js";
import type { ExecutionRow } from "../types/jobTypes";

/**
 * `PENDING` 인 행만 `RUNNING` 으로 조건부 업데이트.
 * 다른 워커가 먼저 선점한 경우 `null` 반환.
 */
export async function claimExecution(
  supabase: SupabaseClient,
  executionId: string
): Promise<ExecutionRow | null> {
  const now = new Date().toISOString();

  const { data, error } = await supabase
    .from("executions")
    .update({
      status: "RUNNING",
      started_at: now,
      heartbeat_at: now,
    })
    .eq("id", executionId)
    .eq("status", "PENDING")
    .select("*")
    .maybeSingle();

  if (error) throw error;
  return data as ExecutionRow | null;
}
