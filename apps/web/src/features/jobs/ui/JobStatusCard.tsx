"use client";

import {
  getJobStatusLabel,
  getJobStatusTone,
  isTerminalJobStatus,
  type Job,
} from "@/entities/job/model/job";
import { formatDateTime } from "@/shared/lib/date";
import { Badge } from "@/shared/ui/Badge";
import { DescriptionList } from "@/shared/ui/DescriptionList";
import { SectionCard } from "@/shared/ui/SectionCard";

function getStatusDescription(job: Job) {
  if (job.status === "completed") {
    return "전송이 완료되었습니다.";
  }

  if (job.status === "failed") {
    return "전송 처리에 실패했습니다.";
  }

  if (isTerminalJobStatus(job.status)) {
    return "처리가 종료되었습니다.";
  }

  return "진행 중입니다.";
}

export function JobStatusCard({ job }: { job: Job }) {
  return (
    <SectionCard title="Job 상태" description={getStatusDescription(job)}>
      <div className="space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0 flex-1">
            <div className="truncate text-sm font-semibold text-[var(--app-text)]">
              jobId: {job.id}
            </div>
            <div className="mt-1 text-sm text-[var(--app-muted)]">
              inquiryId: {job.inquiryId || "-"}
            </div>
          </div>
          <Badge tone={getJobStatusTone(job.status)}>{getJobStatusLabel(job.status)}</Badge>
        </div>

        <DescriptionList
          items={[
            { label: "생성 시각", value: formatDateTime(job.createdAt) },
            { label: "갱신 시각", value: formatDateTime(job.updatedAt) },
            { label: "시작 시각", value: formatDateTime(job.startedAt) },
            { label: "종료 시각", value: formatDateTime(job.finishedAt) },
          ]}
        />
      </div>
    </SectionCard>
  );
}
