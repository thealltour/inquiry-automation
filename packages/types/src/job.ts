import type { SiteType } from "./site";

/**
 * `reply_jobs.status` — 전송 큐 생명주기.
 */
export type ReplyJobStatus =
  | "queued"
  | "picked"
  | "executing"
  | "confirming"
  | "succeeded"
  | "failed"
  | "retry_wait";

/** 답장 전송 작업 (`reply_jobs`) — `target_agent_id` 로 익스텐션 에이전트에 라우팅 */
export interface ReplyJob {
  id: string;
  inquiry_id: string;
  site_type: SiteType;
  target_agent_id: string;
  reply_text: string;
  status: ReplyJobStatus;
  queued_at: string;
  started_at: string | null;
  finished_at: string | null;
  retry_count: number;
  error_message: string | null;
  created_at: string;
  updated_at: string;
}
