/** POST /inquiries/:id/drafts */
export interface SaveReplyDraftRequestDto {
  replyText: string;
  /** 작성 주체 식별(앱 사용자 등) — 필수, 공백 불가 */
  createdBy: string;
}

export interface ReplyDraftItemDto {
  id: string;
  inquiryId: string;
  siteType: string;
  replyText: string;
  createdBy: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface SaveReplyDraftResponseDto {
  draft: ReplyDraftItemDto;
}

/** GET /inquiries/:id/drafts */
export interface ListReplyDraftsResponseDto {
  items: ReplyDraftItemDto[];
}
