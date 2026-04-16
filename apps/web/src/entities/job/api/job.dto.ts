export type JobDto = {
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
  message?: string | null;
  resultMessage?: string | null;
  createdAt?: string;
  updatedAt?: string;
};

export type JobResponseDto = {
  job?: JobDto;
};
