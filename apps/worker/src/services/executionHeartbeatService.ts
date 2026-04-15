import type { SupabaseClient } from "@supabase/supabase-js";
import { markHeartbeat } from "../health/healthState";

/**
 * `RUNNING` 인 execution 의 `heartbeat_at` 을 갱신합니다.
 * (claim 시점에 이미 한 번 세팅된 뒤, 실행 중 주기적으로 호출)
 */
export async function touchExecutionHeartbeat(
  supabase: SupabaseClient,
  params: { executionId: string }
): Promise<void> {
  const now = new Date().toISOString();

  const { error } = await supabase
    .from("executions")
    .update({ heartbeat_at: now })
    .eq("id", params.executionId)
    .eq("status", "RUNNING");

  if (error) throw error;
  markHeartbeat();
}

/** `touchExecutionHeartbeat` 와 동일 — 이후 주기/시작 로깅 분리 시 확장 */
export const markExecutionRunningHeartbeat = touchExecutionHeartbeat;
