import type { SiteType } from "./site";

/** 앱에서 편집 중인 답장 초안 (`reply_drafts`) */
export interface ReplyDraft {
  id: string;
  inquiry_id: string;
  site_type: SiteType;
  reply_text: string;
  /** 모바일 사용자·내부 주체 등 자유 형식 식별자 */
  created_by: string | null;
  created_at: string;
  updated_at: string;
}
