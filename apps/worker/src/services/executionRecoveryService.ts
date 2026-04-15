import type { SupabaseClient } from "@supabase/supabase-js";

import { workerConfig } from "../config/workerConfig";
import { createExecutionEventSafe } from "./executionEventService";

const RUNNING_STALE_SCAN_LIMIT = 200;

function isStaleRow(
  row: { heartbeat_at?: string | null; started_at?: string | null },
  staleMs: number
): boolean {
  if (row.heartbeat_at != null && String(row.heartbeat_at).trim() !== "") {
    const t = new Date(row.heartbeat_at).getTime();
    return Number.isFinite(t) && t < staleMs;
  }
  if (row.started_at != null && String(row.started_at).trim() !== "") {
    const t = new Date(row.started_at).getTime();
    return Number.isFinite(t) && t < staleMs;
  }
  return false;
}

/**
 * `RUNNING` 이지만 heartbeat(또는 구버전에서는 `started_at`)가 오래된 execution 을 `PENDING` 으로 되돌립니다.
 * - `retry_count` / `next_retry_at` 등은 변경하지 않음
 * - PostgREST 복합 OR 대신 소량 조회 후 일괄 업데이트
 */
export async function recoverStaleExecutions(
  supabase: SupabaseClient,
  params?: { staleThresholdMs?: number }
): Promise<{ id: string }[]> {
  const threshold = params?.staleThresholdMs ?? workerConfig.staleThresholdMs;
  const staleMs = Date.now() - threshold;

  const { data: rows, error } = await supabase
    .from("executions")
    .select("id, heartbeat_at, started_at")
    .eq("status", "RUNNING")
    .limit(RUNNING_STALE_SCAN_LIMIT);

  if (error) throw error;

  const list = (rows ?? []) as Array<{
    id: string;
    heartbeat_at?: string | null;
    started_at?: string | null;
  }>;

  const eligibleIds = list.filter((r) => isStaleRow(r, staleMs)).map((r) => r.id);

  if (eligibleIds.length === 0) return [];

  const { data: updated, error: upError } = await supabase
    .from("executions")
    .update({
      status: "PENDING",
      started_at: null,
      heartbeat_at: null,
    })
    .in("id", eligibleIds)
    .eq("status", "RUNNING")
    .select("id");

  if (upError) throw upError;

  const recovered = (updated ?? []) as { id: string }[];

  for (const row of recovered) {
    await createExecutionEventSafe(supabase, {
      executionId: row.id,
      attemptId: null,
      eventType: "EXECUTION_RECOVERED",
      eventStatus: "RECOVERED",
      message: "Stale RUNNING execution recovered to PENDING",
      metadata: {
        reason: "stale-heartbeat",
        staleThresholdMs: threshold,
      },
    });
  }

  return recovered;
}
