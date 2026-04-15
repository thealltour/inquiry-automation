import type { Inquiry } from "./inquiry";
import type { ReplyJob } from "./job";
import type { Site } from "./site";

/** HTTP JSON(camelCase) 요청·응답 계약 초안은 `apps/api/src/common/dto` 를 참고. */

/** `GET /health` 등 최소 점검용 */
export interface HealthOkDto {
  ok: true;
  service: string;
}

/** 목록 API 등에서 가벼운 문의 행 */
export interface InquirySummaryDto {
  id: string;
  site_type: string;
  external_inquiry_id: string;
  status: string;
  subject: string | null;
  received_at: string | null;
  updated_at: string;
}

/** 단건 조회 시 확장 가능한 페이로드 예시 */
export interface InquiryDetailDto extends Inquiry {}

/** 큐 상태 조회용 최소 필드 */
export interface ReplyJobSummaryDto {
  id: string;
  inquiry_id: string;
  target_agent_id: string;
  status: string;
  queued_at: string;
  retry_count: number;
}

export interface ReplyJobDetailDto extends ReplyJob {}

/** 사이트 마스터 목록 */
export interface SiteListItemDto {
  site_type: string;
  display_name: string;
  is_active: boolean;
}

export interface SiteDetailDto extends Site {}

/** `audit_logs` 행 */
export interface AuditLog {
  id: string;
  event_type: string;
  site_type: string | null;
  inquiry_id: string | null;
  agent_id: string | null;
  payload_json: Record<string, unknown> | null;
  created_at: string;
}

/** `push_devices` 행 */
export type PushPlatform = "ios" | "android";

export interface PushDevice {
  id: string;
  device_token: string;
  platform: PushPlatform;
  is_active: boolean;
  last_seen_at: string | null;
  created_at: string;
  updated_at: string;
}
