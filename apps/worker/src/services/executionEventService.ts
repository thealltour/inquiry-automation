import type { SupabaseClient } from "@supabase/supabase-js";

import type { ExecutionEventStatus, ExecutionEventType } from "../types/jobTypes";

export type CreateExecutionEventParams = {
  executionId: string;
  attemptId?: string | null;
  eventType: ExecutionEventType;
  eventStatus?: ExecutionEventStatus | null;
  message?: string | null;
  errorCode?: string | null;
  metadata?: unknown;
};

export async function createExecutionEvent(
  supabase: SupabaseClient,
  params: CreateExecutionEventParams
): Promise<unknown> {
  const payload = {
    execution_id: params.executionId,
    attempt_id: params.attemptId ?? null,
    event_type: params.eventType,
    event_status: params.eventStatus ?? null,
    message: params.message ?? null,
    error_code: params.errorCode ?? null,
    metadata: params.metadata ?? null,
  };

  const { data, error } = await supabase.from("execution_events").insert(payload).select("*").maybeSingle();

  if (error) throw error;
  return data;
}

export async function createExecutionEventSafe(
  supabase: SupabaseClient,
  params: CreateExecutionEventParams
): Promise<unknown | null> {
  try {
    return await createExecutionEvent(supabase, params);
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : String(error);
    console.error("[WORKER][EVENT][ERROR]", {
      executionId: params.executionId,
      attemptId: params.attemptId ?? null,
      eventType: params.eventType,
      message,
    });
    return null;
  }
}
