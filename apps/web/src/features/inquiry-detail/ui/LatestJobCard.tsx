"use client";

import Link from "next/link";
import {
  getJobStatusLabel,
  getJobStatusTone,
  type Job,
} from "@/entities/job/model/job";
import { formatShortDateTime } from "@/shared/lib/date";
import { Badge } from "@/shared/ui/Badge";
import { getButtonClassName } from "@/shared/ui/Button";
import { SectionCard } from "@/shared/ui/SectionCard";

export function LatestJobCard({ job }: { job: Job | null }) {
  return (
    <SectionCard title="최신 Job" description="가장 최근 전송 job 상태를 확인합니다.">
      <div className="space-y-3">
        {job ? (
          <>
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0 flex-1">
                <div className="truncate text-sm font-semibold text-[var(--app-text)]">
                  jobId: {job.id}
                </div>
                <div className="mt-1 text-sm text-[var(--app-muted)]">
                  최근 갱신: {formatShortDateTime(job.updatedAt ?? job.createdAt)}
                </div>
              </div>
              <Badge tone={getJobStatusTone(job.status)}>{getJobStatusLabel(job.status)}</Badge>
            </div>

            <Link
              href={`/jobs/${job.id}`}
              className={getButtonClassName({ variant: "secondary" })}
            >
              Job 보기
            </Link>
          </>
        ) : (
          <div className="text-sm text-[var(--app-muted)]">아직 전송 job이 없습니다.</div>
        )}
      </div>
    </SectionCard>
  );
}
