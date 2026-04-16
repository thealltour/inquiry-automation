export type PaginatedResponseDto<T> = {
  items?: T[];
  total?: number;
  page?: number;
  pageSize?: number;
};

export type InquirySummaryDto = {
  id?: string;
  siteType?: string;
  externalInquiryId?: string;
  customerName?: string | null;
  subject?: string | null;
  status?: string;
  receivedAt?: string | null;
  createdAt?: string;
  updatedAt?: string;
  latestDraft?: ReplyDraftDto | null;
  latestJob?: ReplyJobDto | null;
};

export type ReplyDraftDto = {
  id?: string;
  inquiryId?: string;
  siteType?: string;
  replyText?: string;
  content?: string;
  body?: string;
  text?: string;
  message?: string;
  createdBy?: string | null;
  author?: string | null;
  operatorId?: string | null;
  createdAt?: string;
  updatedAt?: string;
};

export type ReplyJobDto = {
  id?: string;
  inquiryId?: string;
  siteType?: string;
  targetAgentId?: string;
  replyText?: string;
  status?: string;
  queuedAt?: string;
  startedAt?: string | null;
  finishedAt?: string | null;
  retryCount?: number;
  errorMessage?: string | null;
  createdAt?: string;
  updatedAt?: string;
};

export type InquiryDetailBlockDto = {
  id?: string;
  siteType?: string;
  externalInquiryId?: string;
  customerName?: string | null;
  subject?: string | null;
  content?: string | null;
  status?: string;
  receivedAt?: string | null;
  detectedAt?: string | null;
  createdAt?: string;
  updatedAt?: string;
  channelName?: string | null;
  orderNumber?: string | null;
  assignedTo?: string | null;
};

export type InquiryDetailResponseDto = {
  inquiry?: InquiryDetailBlockDto;
  latestDraft?: ReplyDraftDto | null;
  latestJob?: ReplyJobDto | null;
};

export type DraftListResponseDto = {
  items?: ReplyDraftDto[];
};

export type CreateDraftRequestDto = {
  replyText: string;
  createdBy: string;
};

export type CreateDraftResponseDto = {
  draft?: ReplyDraftDto;
  item?: ReplyDraftDto;
  data?: ReplyDraftDto;
};

export type SendInquiryRequestDto = {
  replyText: string;
  requestedBy: string;
};

export type SendInquiryResponseDto = {
  job?: ReplyJobDto;
  jobId?: string;
  data?: {
    job?: ReplyJobDto;
    jobId?: string;
  };
  targetAgentId?: string;
};
