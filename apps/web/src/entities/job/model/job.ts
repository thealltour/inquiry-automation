export type JobStatus = "queued" | "processing" | "completed" | "failed" | "unknown";

export type Job = {
  id: string;
  inquiryId: string;
  siteType: string;
  targetAgentId: string;
  replyText: string;
  status: JobStatus;
  queuedAt: Date | null;
  startedAt: Date | null;
  finishedAt: Date | null;
  retryCount: number;
  errorMessage: string | null;
  message: string | null;
  createdAt: Date | null;
  updatedAt: Date | null;
};

export function getJobStatusLabel(status: JobStatus) {
  switch (status) {
    case "queued":
      return "대기";
    case "processing":
      return "진행 중";
    case "completed":
      return "완료";
    case "failed":
      return "실패";
    default:
      return "알 수 없음";
  }
}

export function getJobStatusTone(status: JobStatus) {
  switch (status) {
    case "queued":
      return "warning" as const;
    case "processing":
      return "info" as const;
    case "completed":
      return "success" as const;
    case "failed":
      return "danger" as const;
    default:
      return "neutral" as const;
  }
}

export function isTerminalJobStatus(status: JobStatus) {
  return status === "completed" || status === "failed";
}
